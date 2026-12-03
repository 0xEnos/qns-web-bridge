'use strict';

// QNS Web Sites publication format v1. Only EVM authority keys are supported.
const QWeb = (() => {
  const namePattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.q$/;
  function recordURL(owner, name) {
    if (!/^0x[0-9a-f]{40}$/i.test(owner) || !namePattern.test(name)) {
      throw new Error('Unsupported QNS authority or name.');
    }
    return 'https://qweb-' + owner.toLowerCase() + '.qstorage.quilibrium.com/' + name + '.json';
  }
  function message(name, origin, expires) {
    if (!namePattern.test(name) || !/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.qstorage\.quilibrium\.com$/.test(origin)
        || !Number.isSafeInteger(expires)) throw new Error('Invalid QStorage route.');
    return ['QNS Web Sites v1', 'Name: ' + name, 'Origin: ' + origin, 'Expires: ' + expires].join('\n');
  }
  async function readJSON(url) {
    const response = await fetch(url, {credentials:'omit', redirect:'error', cache:'no-store', signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('QNS or QStorage record unavailable (' + response.status + ').');
    return response.json();
  }
  async function resolve(input, read = readJSON, verify = ethers.verifyMessage) {
    const url = new URL(input);
    const name = url.hostname;
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || !namePattern.test(name)) {
      throw new Error('Enter a .q website address.');
    }
    const label = name.slice(0, -2);
    const data = await read('https://names.quilibrium.com/resolve/' + label);
    if (data.header?.name !== label || data.header.parent !== null) throw new Error('QNS name unavailable.');
    const owner = data.header.authorityKey;
    const directoryURL = recordURL(owner, name);
    let route;
    let origin;
    let signedText;
    try {
      route = await read(directoryURL);
    } catch {
      // Legacy owners can publish a self-binding in the matching website bucket.
      origin = 'https://' + label + '.qstorage.quilibrium.com';
      route = await read(origin + '/' + name + '.json');
      const now = Math.floor(Date.now() / 1000);
      if (route?.version !== 3 || route.name !== name || route.destination?.kind !== 'qstorage'
          || route.destination.bucket !== label || route.authorityKey?.toLowerCase() !== owner.toLowerCase()
          || !Number.isSafeInteger(route.timestamp) || route.timestamp > now + 300
          || route.timestamp + 90 * 86400 <= now || !/^[0-9a-f]{32}$/.test(route.nonce)) {
        throw new Error('Invalid or expired legacy website record.');
      }
      const destination = JSON.stringify({bucket: label, kind: 'qstorage'});
      signedText = ['QNS Web Bridge v3', 'Name: ' + name, 'Destination: ' + destination,
        'Timestamp: ' + route.timestamp, 'Nonce: ' + route.nonce].join('\n');
    }
    if (!signedText) {
      if (route.name !== name || route.expires <= Date.now()/1000) throw new Error('Missing or expired website record.');
      origin = route.origin;
      signedText = message(name, origin, route.expires);
    }
    const signer = verify(signedText, route.signature);
    if (signer.toLowerCase() !== owner.toLowerCase()) throw new Error('Website signature does not match the current QNS owner.');
    const target = new URL(origin);
    target.pathname = url.pathname;
    target.search = url.search;
    target.hash = url.hash;
    return target.href;
  }
  return {message, recordURL, resolve};
})();
if (typeof module !== 'undefined') module.exports = QWeb;
