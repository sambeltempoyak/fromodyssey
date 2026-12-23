// node tests/sync-merge.test.mjs : progres Belajar HP + laptop digabung, tidak saling menimpa
import assert from 'node:assert/strict';
import { mergeLearning, mergeAll, newlyDone } from '../js/sync-merge.js';

let n = 0; const t = async (name, fn) => { await fn(); n++; console.log(' ok  ' + name); };

const hp = {
  xp: 54, activity: { '2026-12-08': 22, '2026-12-10': 32 }, streak: { count: 1, last: '2026-12-10' },
  lessons: { akar1: { done: true, best: 80, at: '2026-12-08' }, akar2: { done: true, best: 100, at: '2026-12-10' } },
  notes: { 'akar1:3': { text: 'dari HP', at: '2026-12-08' } }, readDone: { 'akar2:5': '2026-12-10' },
  review: [{ lesson: 'akar1', idx: 2, due: '2026-12-09' }], tracker: [{ id: 'x' }],
};
const laptop = {
  xp: 0, activity: {}, streak: { count: 0, last: null }, lessons: {}, notes: {}, readDone: {}, review: [], tracker: [{ id: 'leiden' }],
};

await t('laptop kosong menerima semua pelajaran dari HP; bagian lain laptop tidak disentuh', () => {
  const { state, changed } = mergeLearning(laptop, hp);
  assert.ok(changed);
  assert.deepEqual(Object.keys(state.lessons).sort(), ['akar1', 'akar2']);
  assert.equal(state.xp, 54); assert.equal(state.streak.last, '2026-12-10');
  assert.equal(state.notes['akar1:3'].text, 'dari HP');
  assert.deepEqual(state.tracker, [{ id: 'leiden' }]);
  assert.deepEqual(newlyDone(laptop, state).sort(), ['akar1', 'akar2']);
});
await t('HP tidak kehilangan apa pun kalau laptop yang kosong menulis belakangan', () => {
  const { state, changed } = mergeLearning(hp, laptop);
  assert.equal(changed, false);
  assert.equal(state.xp, 54); assert.equal(Object.keys(state.lessons).length, 2);
});
await t('dua perangkat sama-sama belajar: selesai = selesai, nilai terbaik, XP per hari tidak dobel', () => {
  const other = { xp: 40, activity: { '2026-12-10': 20, '2026-12-11': 20 }, streak: { count: 2, last: '2026-12-11' },
    lessons: { akar2: { done: true, best: 60, at: '2026-12-11' }, akar3: { done: true, best: 90, at: '2026-12-11' } },
    notes: { 'akar1:3': { text: 'dari laptop, lebih baru', at: '2026-12-11' } }, review: [{ lesson: 'akar1', idx: 2, due: '2026-12-12' }, { lesson: 'akar3', idx: 1, due: '2026-12-12' }] };
  const { state } = mergeLearning(hp, other);
  assert.equal(state.lessons.akar2.best, 100); assert.equal(state.lessons.akar2.at, '2026-12-11');
  assert.ok(state.lessons.akar3.done);
  assert.deepEqual(state.activity, { '2026-12-08': 22, '2026-12-10': 32, '2026-12-11': 20 });
  assert.equal(state.xp, 74);
  assert.deepEqual(state.streak, { count: 2, last: '2026-12-11' });
  assert.equal(state.notes['akar1:3'].text, 'dari laptop, lebih baru');
  assert.equal(state.review.length, 2); assert.equal(state.review.find(r => r.lesson === 'akar1').due, '2026-12-09');
});
await t('data rusak/kosong tidak membuat galat', () => {
  assert.doesNotThrow(() => mergeLearning({}, null));
  assert.doesNotThrow(() => mergeLearning(undefined, { lessons: null, review: 'x' }));
});

// ---- skenario lewat Drive tiruan: HP belajar, laptop yang basi menyimpan, buku tetap benar ----
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const listeners = {};
globalThis.window = { addEventListener: (e, f) => { (listeners[e] = listeners[e] || []).push(f); }, dispatchEvent: e => { (listeners[e.type] || []).forEach(f => f(e)); return true; } };
globalThis.Event = class { constructor(x) { this.type = x; } };
globalThis.document = { getElementById: () => null };
const { handle } = await import('./fake-drive.mjs');
globalThis.fetch = async (url, o) => ({ json: async () => handle(JSON.parse(o.body)) });
const U = await import('../js/util.js');
const D = await import('../js/drive.js');
const j = await D.call('login', { idToken: 'test' });
D.setDriveCfg({ url: 'x', key: '', sync: true, session: j.session, email: j.email, exp: j.exp });

await t('Drive: HP mengirim progres, laptop basi menyimpan → Drive tetap punya pelajaran HP, laptop ikut menerimanya', async () => {
  // HP
  U.replaceState(hp); await D.pushState(false);
  // laptop (perangkat lain, belum pernah belajar) menyimpan sesuatu yang lain
  U.replaceState({ ...laptop, updatedAt: Date.now() + 5000 }); await D.pushState(false);
  const remote = await D.pullState();
  assert.equal(Object.keys(remote.state.lessons).length, 2, 'Drive kehilangan pelajaran HP');
  assert.deepEqual(remote.state.tracker, [{ id: 'leiden' }]);
  assert.equal(Object.keys(U.S().lessons).length, 2, 'laptop tidak menerima pelajaran HP');
});
await t('Drive: "Pakai versi Drive" tetap menyimpan pelajaran perangkat ini', async () => {
  U.replaceState({ ...laptop, lessons: { akar9: { done: true, best: 70, at: '2026-12-11' } } });
  const remote = await D.pullState();
  const kept = D.keepLearning(remote.state);
  assert.ok(kept.lessons.akar9 && kept.lessons.akar1 && kept.lessons.akar2);
});


// ---- 1.13: seluruh progres otomatis, tanpa "pakai versi mana?" ----
await t('mergeAll: tiap bagian diambil dari sisi yang terakhir mengubahnya', () => {
  const hp = { updatedAt: 300, stamps: { tracker: 300, papers: 100 }, tracker: [{ id: 'hp' }], papers: [{ id: 'p-lama' }], lessons: {} };
  const lap = { updatedAt: 200, stamps: { tracker: 50, papers: 200 }, tracker: [{ id: 'lama' }], papers: [{ id: 'p-baru' }], lessons: { a: { done: true } } };
  const { state, changed, keys } = mergeAll(hp, lap);
  assert.ok(changed);
  assert.deepEqual(state.tracker, [{ id: 'hp' }]);
  assert.deepEqual(state.papers, [{ id: 'p-baru' }]);
  assert.ok(state.lessons.a.done);
  assert.deepEqual(state.stamps, { tracker: 300, papers: 200 });
  assert.ok(keys.includes('lessons') && keys.includes('papers') && !keys.includes('tracker'));
  assert.equal(mergeAll(state, hp).changed, false, 'menggabung lagi tidak boleh mengubah apa-apa');
});
await t('mergeAll: data lama tanpa cap waktu memakai updatedAt; perangkat baru mengambil semuanya', () => {
  assert.deepEqual(mergeAll({ updatedAt: 1, seen: { x: 'skip' } }, { updatedAt: 9, seen: { x: 'saved' } }).state.seen, { x: 'saved' });
  assert.deepEqual(mergeAll({ updatedAt: 9, seen: { x: 'skip' } }, { updatedAt: 1, seen: { x: 'saved' } }).state.seen, { x: 'skip' });
  const fresh = { updatedAt: 0, stamps: {}, tracker: [], profile: { name: 'Berta' } };
  const r = mergeAll(fresh, { updatedAt: 5, stamps: {}, tracker: [{ id: 't' }], profile: { name: 'Berta', location: 'Canberra' } });
  assert.deepEqual(r.state.tracker, [{ id: 't' }]); assert.equal(r.state.profile.location, 'Canberra');
  assert.doesNotThrow(() => mergeAll({}, null));
});
await t('Drive: dua perangkat, tanpa modal: Pelacak di laptop + bacaan di HP sama-sama selamat', async () => {
  const S = U.S, jeda = () => new Promise(r => setTimeout(r, 5));   // cap waktu dalam ms: tanpa jeda dua perangkat bisa seri
  // pindah 'perangkat': pasang salinan localStorage-nya apa adanya (tanpa dianggap perubahan baru)
  const device = copy => { const st = S(); for (const k of Object.keys(st)) delete st[k]; Object.assign(st, JSON.parse(JSON.stringify(copy))); U.persist(); };
  // HP
  U.replaceState({ ...hp, tracker: [] }); await D.syncNow(false);
  const hpCopy = JSON.parse(JSON.stringify(S()));
  // laptop menerima, lalu menambah Pelacak
  U.resetState(); await D.syncNow(false);
  assert.equal(Object.keys(S().lessons).length, 2);
  await jeda(); S().tracker = [{ id: 'leiden' }]; U.save(); await D.syncNow(false);
  const lapCopy = JSON.parse(JSON.stringify(S()));
  // HP (masih memegang data lama) menyimpan bacaan, lalu sinkron
  await jeda(); device(hpCopy); S().papers = [{ id: 'kohn' }]; U.save(); await D.syncNow(false);
  assert.deepEqual(S().tracker, [{ id: 'leiden' }], 'HP tidak menerima Pelacak dari laptop');
  assert.deepEqual(S().papers, [{ id: 'kohn' }]);
  // laptop melihat lagi
  device(lapCopy); await D.syncNow(false);
  assert.deepEqual(S().papers, [{ id: 'kohn' }], 'laptop tidak menerima bacaan dari HP');
  assert.deepEqual(S().tracker, [{ id: 'leiden' }]);
  const remote = await D.pullState();
  assert.deepEqual(remote.state.papers, [{ id: 'kohn' }]); assert.deepEqual(remote.state.tracker, [{ id: 'leiden' }]);
});

console.log(`\n${n} uji lulus`);
