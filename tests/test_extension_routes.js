'use strict';

const assert = require('node:assert/strict');
const ethers = require('../extension/vendor/ethers.umd.min.js');
const qweb = require('../extension/qweb.js');

async function signedRoutes() {
  const wallet = ethers.Wallet.createRandom();
  const name = 'second.q';
  const origin = 'https://second-site.qstorage.quilibrium.com';
  const expires = Math.floor(Date.now() / 1000) + 60;
  const signature = await wallet.signMessage(qweb.message(name, origin, expires));
  const record = {name, origin, expires, signature};
  let authority = wallet.address;
  const read = async url => {
    if (url === 'https://names.quilibrium.com/resolve/second') {
      return {header: {authorityKey: authority, name: 'second', parent: null}};
    }
    assert.equal(url, qweb.recordURL(authority, name));
    return record;
  };
  const open = path => qweb.resolve('https://second.q' + path, read, ethers.verifyMessage);
  assert.equal(await open('/trade?item=7#buy'), origin + '/trade?item=7#buy');
  assert.equal(new URL(await open('//outside.org/path')).origin, origin);
  authority = ethers.Wallet.createRandom().address;
  await assert.rejects(open('/'), /current QNS owner/);
  authority = wallet.address;
  record.origin = 'https://fake.qstorage.quilibrium.com';
  await assert.rejects(open('/'), /signature/i);
  record.expires = 0;
  await assert.rejects(open('/'), /expired/);
  record.version = 2;
  record.expires = expires;
  record.origin = 'https://www.example.com';
  record.signature = await wallet.signMessage(qweb.websiteMessage(name, record.origin, expires));
  assert.equal(await open('/trade?item=7#buy'), 'https://www.example.com/trade?item=7#buy');
  assert.equal(new URL(await open('//outside.org/path')).origin, record.origin);
  for (const badOrigin of ['http://example.org', 'https://localhost', 'https://127.0.0.1',
    'https://other.q', 'https://user@example.org', 'https://example.org/a']) {
    assert.throws(() => qweb.websiteMessage(name, badOrigin, expires), /HTTPS origin/);
  }
  record.origin = 'https://www.other.example.com';
  await assert.rejects(open('/'), /signature/i);
}
signedRoutes().then(() => console.log('Signed QStorage and HTTPS route tests passed.')).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
