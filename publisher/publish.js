'use strict';
const field = id => document.getElementById(id);
field('form').addEventListener('submit', async event => {
  event.preventDefault();
  const result = field('result');
  try {
    const name = field('name').value.trim().toLowerCase();
    const bucket = field('bucket').value.trim().toLowerCase();
    const origin = 'https://' + bucket + '.qstorage.quilibrium.com';
    const expires = Math.floor(Date.now()/1000) + 90 * 86400;
    const message = QWeb.message(name, origin, expires);
    if (!window.ethereum) throw new Error('Open this page with your QNS owner wallet enabled.');
    const [owner] = await window.ethereum.request({method:'eth_requestAccounts'});
    const url = QWeb.recordURL(owner, name);
    const hex = Array.from(new TextEncoder().encode(message), byte => byte.toString(16).padStart(2, '0')).join('');
    const signature = await window.ethereum.request({method:'personal_sign', params:['0x' + hex, owner]});
    const json = JSON.stringify({name, origin, expires, signature}, null, 2);
    const link = document.createElement('a');
    link.download = name + '.json';
    link.href = URL.createObjectURL(new Blob([json], {type:'application/json'}));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    result.textContent = 'Publish the downloaded JSON at ' + url + ' using the wallet that currently owns the QNS name. Renew it before ' + new Date(expires*1000).toISOString().slice(0,10) + '.';
  } catch (error) { result.textContent = error.message; }
});
