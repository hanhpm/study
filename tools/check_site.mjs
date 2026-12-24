// Safety check of what goes public. Run: node tools/check_site.mjs   (the pre-commit hook runs it too)
// It fails when a book, a secret, a private path, outside code or a broken link is about to be published.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'docs'), bad = [], no = (ok, m) => { if (!ok) bad.push(m); };
const walk = d => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.relative(ROOT, path.join(f.parentPath, f.name)).replaceAll('\\', '/'));
const site = walk(OUT), have = new Set(site), all = site.concat(walk(path.join(ROOT, 'tools')), ['README.md', '.gitignore', '.gitattributes'].filter(f => fs.existsSync(path.join(ROOT, f))));

// 1. What git would publish: only the website, its tools and the README
let staged = []; try { staged = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean); } catch { /* no repository yet */ }
staged.forEach(f => no(/^(docs|tools)\/|^(README\.md|\.gitignore|\.gitattributes)$/.test(f), 'must not be in git: ' + f));
// 2. File types. A copied book or archive has another ending.
site.forEach(f => { no(/\.(html|js|css|mp3|png|webmanifest)$|\/\.nojekyll$/.test(f), 'file type not allowed: ' + f); no(fs.statSync(path.join(ROOT, f)).size < 5e6, 'too large for a page file: ' + f); if (f.endsWith('.mp3')) no(/^docs\/(english\/ielts|french\/delf)\/audio\/(path\/)?[\w-]+\.mp3$/.test(f), 'audio from elsewhere: ' + f); });
// 3. Secrets and private details
const SECRET = { 'GitHub token': /gh[pousr]_\w{20,}|github_pat_\w{20,}/, 'API key': /sk-[\w-]{20,}|AIza[\w-]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[\w-]+|hf_\w{20,}/, 'private key': /-----BEGIN [A-Z ]*PRIVATE KEY/, 'login token': /eyJ[\w-]{20,}\.[\w-]{10,}/, 'password': /(password|passwd|secret|api_?key)\s*[:=]\s*['"][^'"]{6,}/i };
const PRIVATE = { 'path on the computer': /\b[A-Z]:[\\/](Users|Downloads)|USTH-MASTER|file:\/\/\//, 'book or paper on the computer': /[\w)%-]{3,}\.(pdf|docx|epub|cbz)\b/i, 'private note': /\bADHD\b|the learner (is|has|does|writes|said)|weak in maths/i };
const MAIL = /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi, SAMPLE = new Set(['robin@mail.fr', 'lan@mail.fr', 'recrutement@mdm.fr', 'lan.pham@gmail.com', 'caroline@webzine.ch', 'lan@fmail.fr', 'correspond@nce.com']); // made up for the exercises
for (const f of all.filter(f => /\.(html|js|mjs|css|md|webmanifest)$|\.git/.test(f))) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8'), own = f === 'tools/check_site.mjs' || f === 'tools/build_site.mjs';
  for (const k in SECRET) no(!SECRET[k].test(s), `${k} in ${f}`);
  if (!own) { for (const k in PRIVATE) { const m = s.match(PRIVATE[k]); no(!m, `${k} in ${f}: ${m && m[0].slice(0, 80)}`); } (s.match(MAIL) || []).forEach(m => no(SAMPLE.has(m), `e-mail address in ${f}: ${m}`)); }
}
// 4. Every page is locked, and its scripts are ours
for (const f of site.filter(f => f.endsWith('.html'))) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8'), csp = (s.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  no(csp.startsWith("default-src 'none'") && /base-uri 'none'/.test(csp) && /form-action 'none'/.test(csp), 'no lock on ' + f); no(!/script-src[^;]*('unsafe|https?:|\*)/.test(csp), 'scripts too open on ' + f); no(/noindex/.test(s), 'search engines not told to stay away: ' + f);
  if (/404/.test(f)) continue;
  no(/connect-src 'none'/.test(csp) && /worker-src 'none'/.test(csp), 'network or workers open on ' + f); no(s.indexOf('Content-Security-Policy') < s.indexOf('<script'), 'script before the lock on ' + f);
  for (const [, x] of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) no(csp.includes('sha256-' + crypto.createHash('sha256').update(x).digest('base64')), 'script without permission on ' + f);
  no(!/\son[a-z]+\s*=\s*["']/i.test(s.replace(/<script[\s\S]*?<\/script>/g, '')), 'inline handler on ' + f); no(!/javascript:/i.test(s), 'javascript: link on ' + f);
  // 5. Links lead somewhere, with the exact capital letters (the server is stricter than Windows)
  for (const [, x] of s.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) { if (/^https:\/\/(www\.youtube\.com|tatoeba\.org)\//.test(x) || /^data:/.test(x)) continue; no(!/^[a-z]+:|^\/\//i.test(x), `outside address on ${f}: ${x}`); const t = path.posix.join(path.posix.dirname(f), decodeURIComponent(x)); no(have.has(t) || have.has(t + 'index.html'), `broken link on ${f}: ${x}`); }
  for (const m of s.matchAll(/<a[^>]*target="_blank"[^>]*>/g)) no(/noopener/.test(m[0]), 'link without noopener on ' + f);
}
// 6. Nothing in the scripts talks to the network, builds code from text, or mines
for (const f of site.filter(f => f.endsWith('.js'))) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'), m = s.match(/\beval\s*\(|new Function|\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|new Worker|serviceWorker|importScripts|WebAssembly|document\.write|document\.cookie|atob\s*\(|<script/); no(!m, `forbidden code in ${f}: ${m && m[0]}`); }
console.log(`${site.length} website files, ${staged.length} files in git`); console.log(bad.length ? bad.length + ' problems:\n' + [...new Set(bad)].slice(0, 60).join('\n') : 'Safe to publish'); process.exit(bad.length ? 1 : 0);
