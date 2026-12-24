// Builds docs/, the public website, from the study folder. Run: node tools/build_site.mjs
// Only the files listed here are copied. Books, test papers, notes and the list of files on the computer never are.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'docs');
const EN = '11_IELTS-and-English/Destination', FR = '12_French/Practice';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const put = (f, x) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, x); };
const swap = (s, a, b, what) => { const t = s.replace(a, b); if (t === s) throw new Error('Nothing to replace: ' + what); return t; };
const names = s => s.replaceAll(EN, 'english/ielts').replaceAll(FR, 'french/delf').replaceAll('START-HERE.html', 'index.html');

// ---------- Scripts ----------
// Working notes at the top of a file and on lines of their own stay on the computer.
const uncomment = s => s.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
const special = {
  [EN + '/data/ielts.js']: s => swap(s, /\/\/ Local books\.[\s\S]*$/, 'window.LIBRARY = [];\n', 'local books'),
  [FR + '/data/plan.js']: s => swap(swap(swap(s, /window\.CLASS_PDF = .*\n/, '', 'class exercises'), /file: '[^']*', work: '[^']*', /g, '', 'textbook files'), /,\s*\['Sách trong máy bạn', \[[\s\S]*?\]\]\]/, '', 'books on the computer'),
};
const script = f => names(uncomment((special[f] || (x => x))(read(f))));

// ---------- Pages ----------
const sha = x => "'sha256-" + crypto.createHash('sha256').update(x, 'utf8').digest('base64') + "'";
// Nothing from other sites runs here, no page may send data anywhere (connect-src), and there are no workers or WebAssembly, which coin miners need.
const csp = html => ["default-src 'none'", "script-src 'self' " + [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => sha(m[1])).join(' '), "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "media-src 'self' blob:", "manifest-src 'self'", "connect-src 'none'", "worker-src 'none'", "frame-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"].map(x => x.trim()).join('; ');
function page(html, up) {
  html = names(html).replace(/<!--[\s\S]*?-->/g, '');
  // Links to files that are not on the website become plain text.
  html = html.replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, href, text) => /USTH-MASTER|00_Statistics|\.(pdf|jpe?g|png|docx?)(#|$)/i.test(href) ? `<span title="This file is only on your own computer">${text}</span>` : all);
  const head = `<meta http-equiv="Content-Security-Policy" content="${csp(html)}">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, nofollow, noarchive, noai, noimageai">
<script src="${up}assets/guard.js"></script>
<link rel="manifest" href="${up}manifest.webmanifest"><link rel="icon" type="image/png" href="${up}assets/icon-192.png"><link rel="apple-touch-icon" href="${up}assets/icon-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Học mỗi ngày">
<meta name="theme-color" content="#f4f7f8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#13191b" media="(prefers-color-scheme: dark)">
`;
  return swap(html, /(<meta charset="utf-8">\s*)/i, (_, m) => m.trim() + '\n' + head, 'charset');
}
function home() {
  const s = read('START-HERE.html'), style = s.match(/<style>[\s\S]*?<\/style>/)[0], js = [...s.matchAll(/<script src="[^"]*"><\/script>/g)].map(m => m[0]).join('\n');
  return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Học mỗi ngày</title>
${style}<link rel="stylesheet" href="assets/today.css"></head>
<body><nav class="tabs" aria-label="Chính"><a href="#today">Hôm nay</a><a href="lessons/index.html">Statistics</a><a href="${EN}/index.html">IELTS</a><a href="${FR}/index.html">Tiếng Pháp</a></nav>
<div id="today"><noscript>Trang này cần JavaScript.</noscript></div>
${js}
</body></html>
`;
}

// ---------- Build ----------
fs.rmSync(OUT, { recursive: true, force: true });
put('.nojekyll', '');
put('index.html', page(home(), ''));
put('404.html', `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>Không có trang này</title></head>
<body style="font:18px/1.5 system-ui,sans-serif;margin:3rem 1.5rem"><p>Không có trang này. Hãy mở lại trang Hôm nay từ biểu tượng trên màn hình.</p></body></html>
`);
for (const f of ['streak.js', 'today.js', 'transfer.js', 'videos.js', 'practice.js', 'practice-site/engine.js', 'practice-site/path.js', 'practice-site/app.js']) put('assets/' + f, script('assets/' + f));
for (const f of ['style.css', 'today.css', 'practice-site/style.css']) put('assets/' + f, read('assets/' + f).replace(/^\s*\/\*[\s\S]*?\*\/\s*/, ''));
for (const f of ['guard.js', 'icon-180.png', 'icon-192.png', 'icon-512.png']) put('assets/' + f, fs.readFileSync(path.join(ROOT, 'tools/web', f)));
put('manifest.webmanifest', JSON.stringify({ name: 'Học mỗi ngày', short_name: 'Học mỗi ngày', lang: 'vi', start_url: './index.html', scope: './', display: 'standalone', background_color: '#f4f7f8', theme_color: '#f4f7f8', icons: [192, 512].map(n => ({ src: `assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }, null, 1) + '\n');

for (const d of ['lessons', 'reference']) for (const f of fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.html'))) {
  let s = read(d + '/' + f).replace(/\bUSTH\s+/g, '');
  if (/timed-paper/.test(f)) s = swap(s, /(<p class="lead">[\s\S]*?)(<\/p>)/, '$1 The paper is not on this website: open your own copy.$2', f);
  put(d + '/' + f, page(s, '../'));
}
for (const [src, to] of [[EN, 'english/ielts'], [FR, 'french/delf']]) {
  let html = read(src + '/index.html').replace(/<script>if \(\/\[\?&\]c=fr[\s\S]*?<\/script>\n?/, '');
  for (const [, f] of html.matchAll(/<script src="((?:data|assets)\/[^"]+)"/g)) put(`${to}/${f}`, f === 'data/ielts-tests.js' ? 'window.READING = []; window.LISTENING = [];\n' : script(`${src}/${f}`));
  put(to + '/index.html', page(html, '../../'));
  fs.cpSync(path.join(ROOT, src, 'audio'), path.join(OUT, to, 'audio'), { recursive: true, filter: p => fs.statSync(p).isDirectory() || p.endsWith('.mp3') });
}
let n = 0, size = 0; for (const f of fs.readdirSync(OUT, { recursive: true, withFileTypes: true })) if (f.isFile()) { n++; size += fs.statSync(path.join(f.parentPath, f.name)).size; }
console.log(`docs/: ${n} files, ${(size / 1e6).toFixed(0)} MB. Next: node tools/check_site.mjs`);
