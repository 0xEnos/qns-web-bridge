'use strict';
QWeb.resolve(location.hash.slice(1)).then(url => location.replace(url)).catch(error => {
  document.getElementById('status').textContent = 'Cannot open this .q website. ' + error.message;
});
