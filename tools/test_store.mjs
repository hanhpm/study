// Tests of the storage rules in assets/store.js. Run: node tools/test_store.mjs [assets folder]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), DIR = [process.argv[2], path.join(HERE, '../assets'), path.join(HERE, '../docs/assets')].find(d => d && fs.existsSync(path.join(d, 'store.js')));
let day = '2027-01-10', now = null; // the clock of the pages
function browser(files = ['store.js', 'streak.js']) {
  const m = new Map(), w = { console, Math, Promise, setTimeout, localStorage: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { if (w.full && String(v).length > w.full) throw new Error('full'); m.set(k, String(v)); }, removeItem: k => m.delete(k), key: i => [...m.keys()][i], get length() { return m.size; } } };
  w.Date = class extends Date { constructor(...a) { a.length ? super(...a) : super(day + 'T12:00:00'); } static now() { return +new w.Date(); } }; w.window = w; vm.createContext(w);
  files.forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), w)); return w;
}
const site = (x = {}) => ({ v: 1, settings: { goal: 20, level: 'A1' }, days: {}, srs: {}, units: {}, log: [], ...x }), same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b), json = JSON.stringify;
const tests = {
  'two versions of a site: nothing finished is lost'() {
    const { Store: S } = browser(), a = site({ days: { '2027-01-01': { n: 10, ok: 8 } }, srs: { 'w:un': { b: 3, due: '2027-01-20', n: 5, miss: 0, last: '2027-01-09' } }, log: [{ t: 1, kind: 'path' }], path: { done: { f01: { day: '2027-01-01', last: '2027-01-01', ok: 15, n: 20, stars: 1 } }, miss: ['w:un'] } });
    const b = site({ days: { '2027-01-01': { n: 4, ok: 4 }, '2027-01-02': { n: 7, ok: 7 } }, srs: { 'w:un': { b: 1, due: '2027-01-03', n: 2, miss: 1, last: '2027-01-02' }, 'w:deux': { b: 1, due: '2027-01-03', n: 1, miss: 0, last: '2027-01-02' } }, log: [{ t: 1, kind: 'path' }, { t: 2, kind: 'daily' }], path: { done: { f01: { day: '2027-01-02', last: '2027-01-05', ok: 20, n: 20, stars: 3 }, f02: { day: '2027-01-02', last: '2027-01-02', ok: 18, n: 20, stars: 2 } }, miss: ['w:deux'] } });
    const r = S.merge('francais-v1', structuredClone(a), structuredClone(b)); same(r.days, { '2027-01-01': { n: 10, ok: 8 }, '2027-01-02': { n: 7, ok: 7 } });
    assert.equal(r.srs['w:un'].b, 3); assert.ok(r.srs['w:deux']); assert.equal(r.log.length, 2); same(r.path.done.f01, { day: '2027-01-01', last: '2027-01-05', ok: 20, n: 20, stars: 3 }); assert.ok(r.path.done.f02); same(r.path.miss, ['w:un', 'w:deux']);
    same(S.merge('francais-v1', structuredClone(r), structuredClone(b)), JSON.parse(json(r))); // the same file twice changes nothing
  },
  'a level finished in one version is not unfinished again'() {
    const { Store: S } = browser(), at = { id: 'f01', day: '2027-01-02', c: 5, of: 20, ok: [], bad: [], wrong: [] }, r = S.merge('francais-v1', site({ path: { done: {}, miss: [], at } }), site({ path: { done: { f01: { day: '2027-01-02', last: '2027-01-02', stars: 3 } }, miss: [] } }));
    assert.equal(r.path.at, undefined); assert.ok(r.path.done.f01);
    const p = S.merge('francais-v1', site({ path: { done: {}, miss: [], at } }), site({ path: { done: {}, miss: [], at: { ...at, c: 9 } } })); assert.equal(p.path.at.c, 9);
  },
  'a past day keeps its result when the goal, the rules or the history change'() {
    const w = browser(), log = [], days = {}; for (const d of ['2027-01-07', '2027-01-08', '2027-01-09']) days[d] = { n: 12, ok: 12 };
    const put = goal => ['destination-v1', 'francais-v1'].forEach(k => w.Store.set(k, site({ settings: { goal }, days, log }))); put(10); w.Store.set('study-today-v1', { days: { '2027-01-07': 1, '2027-01-08': 1, '2027-01-09': 1 }, did: { '2027-01-07': ['stats'], '2027-01-08': ['stats'], '2027-01-09': ['stats'] } });
    assert.equal(w.Study.streak('2027-01-10').now, 3); const pts = w.Study.book().points('2027-01-08'); assert.equal(w.Study.settle(), 3); assert.equal(w.Study.settle(), 0);
    put(20); assert.equal(w.Study.streak('2027-01-10').now, 3); assert.equal(w.Study.book().points('2027-01-08'), pts);
  },
  'today is not frozen'() { const w = browser(); w.Store.set('study-today-v1', { days: { [day]: 1 }, did: { [day]: ['stats'] } }); assert.equal(w.Study.settle(), 0); same(w.Study.load().hist, {}); },
  'a damaged record is set aside, never written over'() { const w = browser(), t = json(site({ log: [{ t: 1, kind: 'path' }] })).slice(0, -9); w.localStorage.setItem('francais-v1', t); assert.equal(w.Store.get('francais-v1'), null); assert.equal(w.localStorage.getItem('damaged-francais-v1'), t); assert.equal(w.localStorage.getItem('francais-v1'), null); },
  'a file goes out and comes back'() {
    const a = browser(), b = browser(); a.Store.set('francais-v1', site({ days: { '2027-01-01': { n: 9, ok: 9 } } })); a.Store.set('stats-lesson-1', '1'); a.Store.set('stats-lesson-2-at', { solved: ['a', 'b'], of: 9 }); a.localStorage.setItem('another-project', 'x');
    const f = b.Store.unpack(json(a.Store.pack())); assert.ok(b.Store.add(f.data)); same(b.Store.keys(), ['francais-v1', 'stats-lesson-1', 'stats-lesson-2-at']); assert.equal(b.Store.get('francais-v1').days['2027-01-01'].n, 9); assert.equal(b.localStorage.getItem('another-project'), null);
  },
  'files of the earlier versions'() { const { Store: S } = browser(), s = site(); assert.ok(S.unpack(json({ site: 'francais-v1', state: s })).data['francais-v1']); assert.ok(S.unpack(json({ both: { 'destination-v1': s, 'francais-v1': s } })).data['francais-v1']); assert.ok(S.unpack(json(s)).data['destination-v1']); },
  'other files are refused'() { const { Store: S } = browser(); for (const x of ['', 'x', '1', 'null', '[]', '{}', '{"app":"study-all","v":1,"data":{}}', json({ app: 'study-all', v: 1, data: { 'francais-v1': '{"v":1}' } }), json({ app: 'study-all', v: 1, data: { evil: '1' } }), json({ site: 'evil-v1', state: site() })]) assert.equal(S.unpack(x), null, x); },
  'a hostile file loses its HTML and its odd values'() {
    const { Store: S } = browser(), x = '<img src=x onerror=1>', s = site({ settings: { goal: x, level: x, exam: x }, days: { [x]: { n: 1 }, '2027-01-01': { n: x, ok: 1 } }, srs: { a: { b: 99, due: '2027-01-01', last: '2027-01-01' }, c: 5 }, log: [null, 5, { t: 1, kind: 'path', title: x, n: x, wrong: [1, [x]], by: { a: x } }], path: { done: { a: 1 }, miss: [x, 5], at: { id: 'f01' } } });
    const r = S.unpack(json({ app: 'study-all', v: 1, data: { 'francais-v1': json(s), 'study-today-v1': json({ days: { [x]: 1 }, notes: [5, { id: 'a', t: x }], hist: { '2027-01-01': { w: 1, p: [x, 1] } }, did: 7 }) } })).data;
    const f = r['francais-v1'], d = r['study-today-v1']; same(f.settings, { goal: 20 }); same(f.days, { '2027-01-01': { n: 0, ok: 1 } }); same(f.srs, {}); assert.equal(f.log.length, 1); assert.ok(!/[<>]/.test(f.log[0].title)); assert.equal(f.log[0].n, 0); same(f.path, { done: {}, miss: [] }); same(d.hist, {}); same(d.days, {}); assert.equal(d.notes.length, 1); assert.ok(!/[<>]/.test(json(d)));
    const p = S.unpack('{"app":"study-all","v":1,"data":{"francais-v1":' + json('{"__proto__":{"bad":1},"v":1,"settings":{},"days":{},"srs":{},"units":{},"log":[]}') + '}}'); assert.ok(p); assert.equal(({}).bad, undefined);
  },
  'no room left: everything stays as it was'() { const w = browser(); w.Store.set('francais-v1', site()); w.Store.set('stats-lesson-1', '1'); const was = json(w.Store.pack().data); w.full = 400; assert.equal(w.Store.add({ 'stats-lesson-2': '1', 'francais-v1': site({ log: [{ t: 1, kind: 'x', title: 'y'.repeat(500) }] }) }), false); assert.equal(json(w.Store.pack().data), was); },
  'undo after a merge'() { const w = browser(); w.Store.set('stats-lesson-1', '1'); const p = w.Store.pack(); w.Store.add({ 'francais-v1': site(), 'stats-lesson-2': '1' }); w.Store.back(p); same(w.Store.keys(), ['stats-lesson-1']); },
};
let bad = 0; for (const [n, f] of Object.entries(tests)) try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e.stack).split('\n').slice(0, 8).join('\n     ')); }
console.log(bad ? bad + ' failed' : 'All ' + Object.keys(tests).length + ' passed'); process.exit(bad ? 1 : 0);
