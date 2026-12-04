'use strict';

const $ = id => document.getElementById(id);
const NAME = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.q$/;

function normalizeName(value) {
  const name = value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!NAME.test(name)) throw new Error('Enter a name like mysite.q');
  return name;
}

function setStatus(message) { $('status').textContent = message; }

$('open-form').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const name = normalizeName($('open-name').value);
    const result = await chrome.runtime.sendMessage({type: 'open', name});
    if (!result?.ok) throw new Error(result?.message || 'Could not open the QNS tab.');
    window.close();
  } catch (error) { setStatus(error.message); }
});

$('pair-form').addEventListener('submit', async event => {
  event.preventDefault();
  const status = $('pair-status');
  try {
    const name = normalizeName($('pair-name').value);
    const destination = $('pair-destination').value.trim();
    const bucket = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(destination);
    const origin = QWeb.websiteOrigin(bucket
      ? 'https://' + destination.toLowerCase() + '.qstorage.quilibrium.com'
      : destination);
    const [html, ...scripts] = await Promise.all([
      'publish.html', 'qweb.js', 'publish.js',
    ].map(async file => {
      const response = await fetch(chrome.runtime.getURL(file));
      if (!response.ok) throw new Error('Could not prepare the signing page.');
      return response.text();
    }));
    const page = new DOMParser().parseFromString(html, 'text/html');
    page.getElementById('name').setAttribute('value', name);
    page.getElementById('origin').setAttribute('value', origin);
    page.querySelectorAll('script').forEach((script, index) => {
      script.removeAttribute('src');
      script.textContent = scripts[index];
    });
    const download = document.createElement('a');
    download.download = 'sign-' + name + '.html';
    download.href = URL.createObjectURL(new Blob(['<!doctype html>\n', page.documentElement.outerHTML],
      {type: 'text/html'}));
    download.click();
    setTimeout(() => URL.revokeObjectURL(download.href), 10000);
    const signerURL = origin + '/' + download.download;
    const selfBucket = origin === 'https://' + name.slice(0, -2) + '.qstorage.quilibrium.com';
    status.textContent = selfBucket
      ? '1. Upload ' + download.download + ' to this bucket and open ' + signerURL
        + '. 2. Sign with the wallet that owns ' + name + '. 3. Upload the downloaded '
        + name + '.json to this same bucket. No second bucket is needed.'
      : '1. Upload ' + download.download + ' to ' + origin + ' and open ' + signerURL
        + '. 2. Sign with the wallet that owns ' + name + '. 3. Upload the downloaded '
        + name + '.json to the URL shown after signing.';
  } catch (error) {
    status.textContent = error.message;
  }
});
