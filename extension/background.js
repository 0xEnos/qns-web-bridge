'use strict';

importScripts('vendor/ethers.umd.min.js', 'qweb.js');

const sessions = new Map();
const qName = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.q$/;

async function openSite(name) {
  if (typeof name !== 'string' || !qName.test(name)) throw new Error('Enter a .q name.');
  const url = new URL('https://' + name + '/');
  const destination = new URL(await QWeb.resolve(url.href));
  const tab = await chrome.tabs.create({url: 'about:blank'});
  const target = {tabId: tab.id};
  try {
    await chrome.debugger.attach(target, '1.3');
    sessions.set(tab.id, {origin: url.origin, destination: destination.origin});
    await chrome.debugger.sendCommand(target, 'Fetch.enable', {
      patterns: [{urlPattern: url.origin + '/*', requestStage: 'Request'}],
    });
    await chrome.tabs.update(tab.id, {url: url.href});
  } catch (error) {
    await chrome.tabs.remove(tab.id).catch(() => {});
    throw error;
  }
}

function base64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(chunks.join(''));
}

async function serve(target, event) {
  const session = sessions.get(target.tabId);
  const {request, requestId} = event;
  const source = new URL(request.url);
  if (!session || source.origin !== session.origin || !['GET', 'HEAD'].includes(request.method)) {
    throw new Error('Request is outside the active QNS site or is not read-only.');
  }
  const url = new URL(session.destination);
  url.pathname = source.pathname;
  url.search = source.search;
  const response = await fetch(url, {
    method: request.method, redirect: 'error', credentials: 'omit',
    signal: AbortSignal.timeout(15000),
  });
  const type = response.headers.get('content-type') || 'application/octet-stream';
  await chrome.debugger.sendCommand(target, 'Fetch.fulfillRequest', {
    requestId, responseCode: response.status,
    responseHeaders: [
      {name: 'Content-Type', value: type},
      {name: 'Cache-Control', value: 'no-store'},
      {name: 'Content-Security-Policy', value: "worker-src 'none'; object-src 'none'; base-uri 'self'"},
    ],
    body: base64(await response.arrayBuffer()),
  });
}

chrome.debugger.onEvent.addListener((target, method, event) => {
  if (method !== 'Fetch.requestPaused') return;
  serve(target, event).catch(async error => {
    console.error('QNS request failed', error);
    await chrome.debugger.sendCommand(target, 'Fetch.failRequest', {
      requestId: event.requestId, errorReason: 'Failed',
    }).catch(() => {});
  });
});

chrome.debugger.onDetach.addListener(target => sessions.delete(target.tabId));
chrome.tabs.onRemoved.addListener(tabId => sessions.delete(tabId));

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'open') return;
  openSite(message.name).then(() => reply({ok: true}), error => {
    reply({ok: false, message: error.message});
  });
  return true;
});
