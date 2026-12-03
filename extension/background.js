'use strict';

// Keep the original Obscura shortcut for existing installations.
const ROUTES = Object.freeze({
  'obscura.q': 'https://0xenos.qstorage.quilibrium.com',
});

function resolveRoute(input) {
  const source = new URL(input);
  const host = source.hostname.toLowerCase().replace(/\.$/, '');
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.q$/.test(host)) return null;
  const origin = ROUTES[host];
  if (!origin) return null;
  const target = new URL(origin);
  target.pathname = source.pathname;
  target.search = source.search;
  target.hash = source.hash;
  return target.href;
}

// Brave/Chromium extensions cannot install a resolver or TLS authority. The
// packaged declarativeNetRequest rule redirects this exact host before DNS;
// the content is opened from its real public HTTPS origin, so the address bar
// changes to the QStorage URL. It never intercepts non-.q sites.
if (typeof chrome !== 'undefined') {
  // Use the installed extension ID so unpacked and store builds both work.
  async function installLookupRule() {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [2],
      addRules: [{
        id: 2, priority: 1,
        condition: {regexFilter: '^(https?://[a-z0-9-]+\\.q/.*)$', excludedRequestDomains: ['obscura.q'], resourceTypes: ['main_frame']},
        action: {type: 'redirect', redirect: {regexSubstitution: chrome.runtime.getURL('resolve.html') + '#\\1'}},
      }],
    });
  }
  chrome.runtime.onInstalled.addListener(installLookupRule);
  chrome.runtime.onStartup.addListener(installLookupRule);
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || message?.type !== 'sites') return;
    reply({sites: Object.keys(ROUTES).sort()});
  });
}

// Export only for the lightweight Node tests; Chromium ignores this branch.
if (typeof module !== 'undefined') module.exports = {resolveRoute};
