'use strict';
const field = id => document.getElementById(id);
field('form').addEventListener('submit', async event => {
  event.preventDefault();
  const result = field('result');
  try {
    const name = field('name').value.trim().toLowerCase();
    const origin = QWeb.websiteOrigin(field('origin').value.trim());
    if (!window.ethereum) throw new Error('Open this page with your QNS owner wallet enabled.');
    const [owner = ''] = await window.ethereum.request({method:'eth_requestAccounts'});
    if (!/^0x[0-9a-f]{40}$/i.test(owner)) throw new Error('No EVM wallet account is connected.');
    const label = name.slice(0, -2);
    const qnsResponse = await fetch('https://names.quilibrium.com/resolve/' + label,
      {credentials:'omit', cache:'no-store'});
    if (!qnsResponse.ok) throw new Error('Could not check the current QNS owner. Try again later.');
    const qns = await qnsResponse.json();
    if (qns.header?.name !== label || qns.header.parent !== null) {
      throw new Error('This name is not an available top-level QNS name.');
    }
    const authority = String(qns.header.authorityKey || '');
    if (!/^0x[0-9a-f]{40}$/i.test(authority) || owner.toLowerCase() !== authority.toLowerCase()) {
      throw new Error('The connected wallet does not own ' + name + '. Connect its current QNS owner wallet, then sign again.');
    }
    const selfBucketOrigin = 'https://' + label + '.qstorage.quilibrium.com';
    let record, message, url;
    if (origin === selfBucketOrigin) {
      // Keep the QStorage case self-contained: place the signed record beside
      // the site files, avoiding a second owner-specific directory bucket.
      const timestamp = Math.floor(Date.now() / 1000);
      const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
      const nonce = Array.from(nonceBytes, byte => byte.toString(16).padStart(2, '0')).join('');
      const destination = {kind:'qstorage', bucket:label};
      message = ['QNS Web Bridge v3', 'Name: ' + name, 'Destination: ' + JSON.stringify({bucket:label,kind:'qstorage'}),
        'Timestamp: ' + timestamp, 'Nonce: ' + nonce].join('\n');
      record = {version:3, name, destination, authorityKey:authority, timestamp, nonce};
      url = selfBucketOrigin + '/' + name + '.json';
    } else {
      const expires = Math.floor(Date.now()/1000) + 90 * 86400;
      message = QWeb.websiteMessage(name, origin, expires);
      record = {version:2, name, origin, expires};
      url = QWeb.recordURL(owner, name);
    }
    const hex = Array.from(new TextEncoder().encode(message), byte => byte.toString(16).padStart(2, '0')).join('');
    const signature = await window.ethereum.request({method:'personal_sign', params:['0x' + hex, owner]});
    record.signature = signature;
    const json = JSON.stringify(record, null, 2);
    const link = document.createElement('a');
    link.download = name + '.json';
    link.href = URL.createObjectURL(new Blob([json], {type:'application/json'}));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    result.textContent = 'Upload ' + name + '.json to ' + url + '. The extension checks that the signing wallet is the current QNS owner.';
  } catch (error) { result.textContent = error.message; }
});
