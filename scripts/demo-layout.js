module.exports = (links) => (html, data) => {
  // JSON sits in a raw-text HTML element. Encode angle brackets for that boundary.
  const cache = JSON.stringify(data).replace(/</g, '\\u003c')

  return '<!doctype html><html><head><meta charset="utf-8">' +
    '<link rel="stylesheet" href="/index.css"></head><body>' +
    `<nav>${links.map(([href, label]) => `<a data-demo-route href="${href}">${label}</a>`).join(' · ')}</nav>` +
    `<div id="app">${html}</div>` +
    `<script id="app-cache" type="application/json">${cache}</script>` +
    '<script src="/index.js"></script></body></html>'
}
