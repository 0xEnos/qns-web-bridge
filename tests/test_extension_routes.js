'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {resolveRoute} = require('../extension/background.js');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'extension/manifest.json')));
const [rule] = JSON.parse(fs.readFileSync(path.join(root, 'extension/redirect_rules.json')));

assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, ['declarativeNetRequestWithHostAccess']);
assert.equal(manifest.declarative_net_request.rule_resources[0].path, 'redirect_rules.json');
assert.equal(rule.condition.regexFilter, '^https?://obscura\\.q(/.*)?$');
assert.equal(rule.action.redirect.regexSubstitution,
  'https://0xenos.qstorage.quilibrium.com\\1');
assert.deepEqual(rule.condition.resourceTypes, ['main_frame']);

assert.equal(
  resolveRoute('https://obscura.q/market/item?view=1#orders'),
  'https://0xenos.qstorage.quilibrium.com/market/item?view=1#orders'
);
assert.equal(
  resolveRoute('https://obscura.q/assets/site.css?v=2'),
  'https://0xenos.qstorage.quilibrium.com/assets/site.css?v=2'
);
assert.equal(
  resolveRoute('http://obscura.q/'),
  'https://0xenos.qstorage.quilibrium.com/'
);
assert.equal(resolveRoute('https://unknown.q/'), null);
assert.equal(resolveRoute('https://sub.obscura.q/'), null);
assert.equal(resolveRoute('https://example.com/'), null);
assert.equal(resolveRoute('chrome-extension://abcdefghijklmnop/page.html'), null);

const ethers = require('../extension/vendor/ethers.umd.min.js');
const qweb = require('../extension/qweb.js');

async function signedRoutes() {
  let install;
  let update;
  const chrome = {
    runtime: {
      getURL: path => 'chrome-extension://test/' + path,
      onInstalled: {addListener: listener => { install = listener; }},
      onStartup: {addListener() {}}, onMessage: {addListener() {}},
    },
    declarativeNetRequest: {updateDynamicRules: async rules => { update = rules; }},
  };
  require('node:vm').runInNewContext(fs.readFileSync(path.join(root, 'extension/background.js'), 'utf8'), {chrome});
  await install();
  const [dynamic] = update.addRules;
  const pattern = new RegExp(dynamic.condition.regexFilter);
  const address = 'https://second.q/trade?item=7';
  assert.equal(pattern.exec(address)[1], address);
  assert.equal(pattern.test('https://second.q.example.com/'), false);
  assert.equal(dynamic.action.redirect.regexSubstitution, 'chrome-extension://test/resolve.html#' + String.fromCharCode(92) + '1');
  assert.ok(manifest.host_permissions.includes('*://*.q/*'));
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
}
signedRoutes().then(() => console.log('Packaged and signed route tests passed.')).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
