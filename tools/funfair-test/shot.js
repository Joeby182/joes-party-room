// node shot.js <menu|id[,id]> : runs games by stepping the clock, with simple bots poking the screen, and saves pictures
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json', mp3: 'audio/mpeg', png: 'image/png', jpg: 'image/jpeg' };
module.exports = async (vp = { width: 390, height: 664 }) => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.stack).slice(0, 400))); p.on('console', m => { if (/No picture|error/i.test(m.text()) && !/404|ERR_/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://localhost:${srv.address().port}/games/funfair/try.html${process.env.MAP ? '?map=' + process.env.MAP : ''}`, { waitUntil: 'load' });
  return { b, p, errs, ctx, close: async () => { await b.close(); srv.close(); } };
};
