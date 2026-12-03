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
    const route = await read(recordURL(owner, name));
    if (route.name !== name || route.expires <= Date.now()/1000) throw new Error('Missing or expired website record.');
    const signer = verify(message(name, route.origin, route.expires), route.signature);
    if (signer.toLowerCase() !== owner.toLowerCase()) throw new Error('Website signature does not match the current QNS owner.');
    const target = new URL(route.origin);
    target.pathname = url.pathname;
    target.search = url.search;
    target.hash = url.hash;
    return target.href;
  }
  return {message, recordURL, resolve};
})();
if (typeof module !== 'undefined') module.exports = QWeb;
