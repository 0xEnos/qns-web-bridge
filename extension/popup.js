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
