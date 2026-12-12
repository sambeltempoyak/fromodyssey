// ngobrol/ui.js — the whole "Ngobrol bareng Dedek Ngunguk & Kakak Cegu" screen as one reusable kit.
// Any app gets the same feature by mounting it and giving it a server adapter; memory stays with that app's server.
//
//   import { mountNgobrol } from '../lib/ngunguk-cegu/ngobrol/ui.js';
//   const ui = await mountNgobrol(el, { api: (action, payload) => call(action, payload), call: 'Berta', storeKey: 'fromodyssey.ngobrol' });
//   ui.destroy();
//
// api(action, payload) → Promise<{ok, …}> must reach the app's server (Apps Script with server/Ngobrol.gs, or anything speaking the same actions):
//   ngobrol · ngobrol.catat · ngobrol.rapikan · ngobrol.versi · memori.daftar · memori.baca · memori.lupakan · memori.sematkan · memori.izin · rumah.simpan · rumah.muat
// Without a server (api returns {ok:false}) the play still works and they answer from their canned lines.
import { buildGraph } from '../geo.js';
import { CHARACTERS, sizeScale } from '../characters.js';
import { PlushScene } from '../gl.js';
import { Duo, DUO_MOVES, DUO_LABEL } from '../duo.js';
import { Rig } from '../rig.js';
import { WHO } from '../lines.js';
import { liveTurn } from './live.js';
import { NG_ENGINE_VERSION } from './engine.js';
import { GAMES } from '../games/index.js';

const HERE = new URL('.', import.meta.url);
const SOUL_URL = new URL('../soul/soul.json', HERE).href;
const IDS = ['ngunguk', 'cegu'];
const METERS = [['kenyang', '🍌', 'Kenyang'], ['bersih', '🫧', 'Bersih'], ['senang', '✨', 'Senang'], ['energi', '🌙', 'Energi']];
const DECAY = { kenyang: 3, bersih: 1.5, senang: 2, energi: 2 };      // points per hour; floor 20, nothing ever dies
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const reducedPref = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const phone = () => !!(window.matchMedia && matchMedia('(max-width: 820px)').matches);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const JENIS = { 'tentang-berta': 'Tentang kamu', kita: 'Kita', diri: 'Diri sendiri', cerita: 'Cerita berlanjut' };

function freshState(old) {
  const base = { v: 1, at: Date.now(), mode: 'bersama', log: [], events: [], seenIntro: false, goda: { t: 0, n: 0 }, rumah: {} };
  const s = Object.assign(base, old && typeof old === 'object' ? old : {});
  for (const w of IDS) s.rumah[w] = Object.assign({ kenyang: 70, bersih: 80, senang: 70, energi: 75, tidur: false }, s.rumah[w] || {});
  return s;
}
function decay(s, now) {
  const h = Math.max(0, (now - (s.at || now)) / 3600000);
  if (h > 0) for (const w of IDS) {
    const r = s.rumah[w];
    for (const k of Object.keys(DECAY)) {
      if (k === 'energi' && r.tidur) r.energi = clamp(r.energi + 20 * h, 0, 100);
      else r[k] = Math.max(Math.min(r[k], 20), r[k] - DECAY[k] * h);
    }
  }
  s.at = now; return s;
}

export async function mountNgobrol(root, opts = {}) {
  const api = opts.api || (async () => ({ ok: false }));
  const call = opts.call || 'Berta', key = opts.storeKey || 'ngobrol';
  const reduced = opts.reducedMotion ?? reducedPref();
  let S; try { S = freshState(JSON.parse(localStorage.getItem(key) || 'null')); } catch (_) { S = freshState(null); }
  decay(S, Date.now());
  let soul = null; try { soul = await (await fetch(SOUL_URL)).json(); } catch (_) {}
  const R = (soul && soul.reaksi) || {};
  const fill = t => String(t || '').split('{call}').join(call);
  const line = (kind, who) => fill(pick(((R[kind] || {})[who]) || ['…']));
  const save = () => { try { localStorage.setItem(key, JSON.stringify(S)); } catch (_) {} syncSoon(); };
  let syncT = 0; const syncSoon = () => { clearTimeout(syncT); syncT = setTimeout(() => api('rumah.simpan', { rumah: { at: S.at, rumah: S.rumah } }).catch(() => {}), 5000); };

  root.classList.add('ngb');
  root.innerHTML = `
    <header class="ngb-head">
      <h1>Ngobrol <span>bareng Dedek Ngunguk &amp; Kakak Cegu</span></h1>
      <button type="button" class="ngb-btn ngb-open-mem" aria-haspopup="dialog">📖 Kenangan</button>
    </header>
    <p class="ngb-banner" hidden></p>
    <div class="ngb-stage">
      <canvas class="ngb-scene" aria-hidden="true"></canvas><span class="ngb-emoji" hidden>${WHO.ngunguk.emoji} ${WHO.cegu.emoji}</span>
      <div class="ngb-duofx" aria-hidden="true"></div>
      ${['ngunguk', 'cegu'].map(w => `
      <figure class="ngb-char" data-who="${w}" tabindex="0" role="button" aria-label="Pilih ${esc(WHO[w].name)}">
        <div class="ngb-canvas"><div class="ngb-fx" aria-hidden="true"></div></div>
        <figcaption><b>${esc(WHO[w].name)}</b>
          <span class="ngb-meters">${METERS.map(([k, ic, lb]) => `<span class="ngb-meter" data-k="${k}" title="${lb}"><i aria-hidden="true">${ic}</i><span class="ngb-bar"><span></span></span><span class="sr">${lb}</span></span>`).join('')}</span>
        </figcaption>
        <p class="ngb-say" aria-live="polite"></p>
      </figure>`).join('')}
    </div>
    <div class="ngb-acts" role="toolbar" aria-label="Main bareng">
      <button type="button" class="ngb-btn" data-act="makan">🍌 Makan</button>
      <button type="button" class="ngb-btn" data-act="goda">🤭 Goda</button>
      <button type="button" class="ngb-btn" data-act="mandi">🫧 Mandi</button>
      <button type="button" class="ngb-btn" data-act="tidur">🌙 Tidur</button>
      <button type="button" class="ngb-btn" data-act="main">🎲 Main</button>
      <button type="button" class="ngb-btn" data-act="bareng">💞 Bareng</button>
    </div>
    <div class="ngb-tray" hidden></div>
    <section class="ngb-chat" aria-label="Obrolan">
      <div class="ngb-log" aria-live="polite"></div>
      <div class="ngb-mode" role="tablist" aria-label="Ngobrol dengan">
        <button type="button" role="tab" data-mode="ngunguk">${WHO.ngunguk.emoji} Ngunguk</button>
        <button type="button" role="tab" data-mode="bersama">💞 Berdua</button>
        <button type="button" role="tab" data-mode="cegu">${WHO.cegu.emoji} Cegu</button>
      </div>
      <form class="ngb-form">
        <label class="sr" for="ngb-in">Pesan</label>
        <textarea id="ngb-in" rows="2" maxlength="1000" placeholder="Tulis sesuatu…"></textarea>
        <div class="ngb-row">
          <label class="ngb-forget"><input type="checkbox" class="ngb-noremember"> jangan diingat</label>
          <span class="ngb-model" aria-live="polite"></span>
          <button type="submit" class="ngb-btn ngb-send">Kirim</button>
        </div>
      </form>
    </section>
    <div class="ngb-mem" role="dialog" aria-modal="true" aria-label="Buku Kenangan" hidden>
      <div class="ngb-mem-card">
        <header><h2>📖 Buku Kenangan</h2><button type="button" class="ngb-btn ngb-mem-x" aria-label="Tutup">×</button></header>
        <div class="ngb-mem-tabs" role="tablist">
          <button type="button" role="tab" data-tab="ngunguk">${WHO.ngunguk.emoji} Ngunguk</button>
          <button type="button" role="tab" data-tab="bersama">💞 Bersama</button>
          <button type="button" role="tab" data-tab="cegu">${WHO.cegu.emoji} Cegu</button>
          <button type="button" role="tab" data-tab="harian">📔 Harian</button>
        </div>
        <div class="ngb-mem-body"><p class="ngb-muted">Membuka…</p></div>
        <footer><label><input type="checkbox" class="ngb-izin"> Ejak boleh lihat yang mereka tahu tentang aku</label>
          <p class="ngb-muted">Pertumbuhan mereka (kenangan "Kita" dan "Diri sendiri") terlihat di aplikasi Pawon milik Ejak. Yang "Tentang kamu" hanya kalau kamu centang ini.</p></footer>
      </div>
    </div>`;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];

  /* ---------- characters ---------- */
  // 1.6: one stage, both standing side by side (Ngunguk ≈ 0.68 of Cegu's height), with duo moves (hug, dance, boop, twirl, lean, high five)
  const chars = {};
  let scene = null;
  try { scene = new PlushScene($('.ngb-scene'), { maxDpr: 2 }); scene.view.pitch = 0.1; }
  catch (e) { scene = null; $('.ngb-emoji').hidden = false; }
  for (const w of IDS) {
    const fig = $(`.ngb-char[data-who="${w}"]`);
    const c = chars[w] = { fig, rig: new Rig(w, { reducedMotion: reduced }), sayEl: fig.querySelector('.ngb-say') };
    if (scene) try { scene.add(w, buildGraph(CHARACTERS[w], { quality: phone() ? 0.5 : 0.7 }), { scale: sizeScale(w) }); } catch (_) {}
    c.rig.enter(); if (S.rumah[w].tidur) c.rig.setState('sleep');
  }
  const duoFx = $('.ngb-duofx');
  const hearts = (n = 7, glyph = '💗') => {
    if (reduced) n = 2;
    duoFx.innerHTML = Array.from({ length: n }, () => `<span style="--x:${30 + Math.round(Math.random() * 40)}%;--d:${(Math.random() * 0.9).toFixed(2)}s;--s:${(0.7 + Math.random() * 0.7).toFixed(2)}">${glyph}</span>`).join('');
    duoFx.classList.remove('on'); void duoFx.offsetWidth; duoFx.classList.add('on');
  };
  const DUO_ICON = { peluk: '🤗', joget: '💃', boop: '👉', putar: '🌀', sandar: '🫶', tos: '🙌' };
  const DUO_SAID = { peluk: 'berpelukan', joget: 'berjoget', boop: 'saling colek', putar: 'berputar-putar', sandar: 'bersandar', tos: 'tos' };
  const FX = { peluk: '💗', sandar: '💞', tos: '✨', joget: '🎵', putar: '✨', boop: '💫' };
  const duo = new Duo({ ngunguk: chars.ngunguk.rig, cegu: chars.cegu.rig }, { reducedMotion: reduced, onMove: m => setTimeout(() => hearts(m === 'peluk' ? 8 : 5, FX[m] || '💗'), m === 'peluk' ? 700 : 300) });
  const together = (m) => { IDS.forEach(w => { if (S.rumah[w].tidur) S.rumah[w].tidur = false; }); duo.play(m); renderMeters(); save(); };
  let selected = S.mode === 'cegu' ? 'cegu' : 'ngunguk', alive = true, last = performance.now(), frame = 0, raf = 0;
  const loop = (t) => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t; frame++;
    const busy = duo.busy || IDS.some(w => chars[w].rig.busy);
    if (!busy && frame % 2) return;                                   // ~30 fps when calm
    const step = busy ? dt : dt * 2;
    for (const w of IDS) chars[w].rig.update(step);
    const places = duo.update(step);
    if (scene) scene.draw({ ngunguk: chars.ngunguk.rig.pose, cegu: chars.cegu.rig.pose }, places);
  };
  raf = requestAnimationFrame(loop);

  const renderMeters = () => {
    for (const w of IDS) for (const [k] of METERS) {
      const v = Math.round(S.rumah[w][k]), m = chars[w].fig.querySelector(`.ngb-meter[data-k="${k}"]`);
      m.querySelector('.ngb-bar span').style.width = v + '%'; m.dataset.low = v < 30 ? '1' : ''; m.setAttribute('aria-label', `${k} ${v} persen`);
    }
    for (const w of IDS) chars[w].fig.classList.toggle('on', w === selected);
  };
  const bubble = async (w, text, { speaker } = {}) => {
    const c = chars[w]; c.sayEl.textContent = text; c.sayEl.classList.add('show');
    clearTimeout(c.sayT); c.sayT = setTimeout(() => c.sayEl.classList.remove('show'), 5200);
    try { await c.rig.say(text, speaker ? { speaker } : {}); } catch (_) {}
  };
  const event = (txt) => { S.events.push(txt); S.events = S.events.slice(-6); };
  const select = w => { selected = w; renderMeters(); };
  $$('.ngb-char').forEach(f => {
    const go = () => { const w = f.dataset.who; if (selected === w) { chars[w].rig.poke(); } select(w); if (S.rumah[w].tidur) wake(w); };
    f.addEventListener('click', go); f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  const wake = w => { S.rumah[w].tidur = false; chars[w].rig.setState('idle'); bubble(w, line('bangun', w)); save(); };

  /* ---------- play ---------- */
  const tray = $('.ngb-tray');
  const foods = (R.makanan) || { pisang: { label: 'Pisang', emoji: '🍌', favorit: 'ngunguk' }, bakso: { label: 'Bakso', emoji: '🍲', favorit: 'cegu' } };
  const feed = (foodId) => {
    const w = selected, r = S.rumah[w], f = foods[foodId]; if (!f) return;
    if (r.tidur) wake(w);
    if (r.kenyang > 92) { bubble(w, line('kenyang', w)); return; }
    const fav = f.favorit === w;
    r.kenyang = clamp(r.kenyang + (fav ? 35 : 25), 0, 100); r.senang = clamp(r.senang + (fav ? 8 : 3), 0, 100);
    chars[w].rig.setState('happy'); chars[w].rig.fidget(w === 'cegu' ? 'wag' : 'bounce');
    setTimeout(() => chars[w].rig.state === 'happy' && chars[w].rig.setState('idle'), 2200);
    bubble(w, line(fav ? 'makan_favorit' : 'makan', w));
    if (fav) event(`${call} memberi ${WHO[w].short} ${f.label.toLowerCase()} kesukaannya`);
    tray.hidden = true; renderMeters(); save();
  };
  const tease = () => {
    const w = selected, r = S.rumah[w], now = Date.now();
    if (r.tidur) { wake(w); return; }
    if (now - S.goda.t > 5 * 60000) S.goda = { t: now, n: 0 };
    S.goda.n++; chars[w].rig.poke(1.1);
    if (S.goda.n > 4) { r.senang = clamp(r.senang - 2, 0, 100); chars[w].rig.fidget(w === 'cegu' ? 'tilt' : 'raspberry'); bubble(w, line('goda_cukup', w)); if (S.goda.n === 5) event(`${call} menggelitiki ${WHO[w].short} sampai ngambek sebentar`); }
    else { r.senang = clamp(r.senang + 4, 0, 100); chars[w].rig.fidget(w === 'cegu' ? 'whisper' : pick(['wiggle', 'raspberry', 'spin'])); bubble(w, line('goda', w), { speaker: w === 'cegu' && Math.random() < 0.3 ? 'top' : undefined }); }
    renderMeters(); save();
  };
  const bathe = () => {
    const w = selected, r = S.rumah[w];
    if (r.tidur) wake(w);
    const fx = chars[w].fig.querySelector('.ngb-fx');
    fx.innerHTML = Array.from({ length: reduced ? 4 : 14 }, (_, i) => `<span style="--x:${Math.round(Math.random() * 90)}%;--d:${(Math.random() * 1.6).toFixed(2)}s;--s:${(0.6 + Math.random() * 0.9).toFixed(2)}"></span>`).join('');
    fx.classList.add('on'); setTimeout(() => { fx.classList.remove('on'); fx.innerHTML = ''; }, 3600);
    const first = r.bersih < 60;
    r.bersih = 100; r.senang = clamp(r.senang + 3, 0, 100);
    chars[w].rig.fidget(w === 'cegu' ? 'shake' : 'wiggle');
    setTimeout(() => chars[w].rig.fidget(w === 'cegu' ? 'shake' : 'spin'), 1600);
    bubble(w, line('mandi', w));
    if (first) event(`${call} memandikan ${WHO[w].short}`);
    renderMeters(); save();
  };
  const nap = () => {
    const w = selected, r = S.rumah[w];
    if (r.tidur) { wake(w); return; }
    r.tidur = true; chars[w].rig.setState('sleep'); bubble(w, line('tidur', w)); renderMeters(); save();
  };
  const showGames = () => {
    tray.hidden = !tray.hidden || tray.dataset.kind !== 'main'; tray.dataset.kind = 'main';
    tray.innerHTML = (opts.games || GAMES).length ? (opts.games || GAMES).map(g => `<button type="button" class="ngb-btn" data-game="${esc(g.id)}">${esc(g.ikon || '🎲')} ${esc(g.judul)}</button>`).join('')
      : `<p class="ngb-muted">Belum ada permainan. Ejak lagi bikin satu.</p>`;
  };
  $('.ngb-acts').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'makan') {
      const open = tray.hidden || tray.dataset.kind !== 'makan'; tray.dataset.kind = 'makan'; tray.hidden = !open;
      tray.innerHTML = Object.entries(foods).map(([id, f]) => `<button type="button" class="ngb-btn" data-food="${esc(id)}">${esc(f.emoji)} ${esc(f.label)}</button>`).join('') + `<span class="ngb-muted">untuk ${esc(WHO[selected].short)}</span>`;
    } else if (a === 'bareng') {                       // 1.8: pick what they do together
      const open = tray.hidden || tray.dataset.kind !== 'bareng'; tray.dataset.kind = 'bareng'; tray.hidden = !open;
      tray.innerHTML = DUO_MOVES.map(m => `<button type="button" class="ngb-btn" data-duo="${m}">${DUO_ICON[m]} ${esc(DUO_LABEL[m])}</button>`).join('');
    }
    else if (a === 'goda') tease(); else if (a === 'mandi') bathe(); else if (a === 'tidur') nap(); else if (a === 'main') showGames();
  });
  let game = null;
  tray.addEventListener('click', e => {
    const f = e.target.closest('[data-food]'); if (f) return feed(f.dataset.food);
    const dm = e.target.closest('[data-duo]'); if (dm) { const m = dm.dataset.duo; together(m); event(`${call} melihat Ngunguk dan Cegu ${DUO_SAID[m]}`); return; }
    const g = e.target.closest('[data-game]'); if (!g) return;
    const def = (opts.games || GAMES).find(x => x.id === g.dataset.game); if (!def) return;
    if (game) game.destroy();
    const box = document.createElement('div'); box.className = 'ngb-game'; tray.after(box);
    game = def.mount(box, {
      rig: w => chars[w].rig, say: (w, t) => bubble(w, fill(t)), stat: (w, d) => { for (const k in d) S.rumah[w][k] = clamp(S.rumah[w][k] + d[k], 0, 100); renderMeters(); save(); },
      emit: ev => { event(String(ev)); save(); }, save: (k, v) => { S.games = S.games || {}; S.games[def.id + '.' + k] = v; save(); }, load: k => (S.games || {})[def.id + '.' + k],
      close: () => { if (game) game.destroy(); game = null; box.remove(); },
    }) || { destroy() {} };
  });

  /* ---------- chat ---------- */
  const log = $('.ngb-log'), form = $('.ngb-form'), input = $('#ngb-in'), modelTag = $('.ngb-model');
  const name = r => r === 'berta' ? call : WHO[r].short;
  const addLog = (role, text, rec = true) => {
    const p = document.createElement('p'); p.className = 'ngb-msg ' + role;
    p.innerHTML = `<b>${esc(role === 'berta' ? call : WHO[role].emoji + ' ' + name(role))}</b> ${esc(text)}`;
    log.append(p); log.scrollTop = log.scrollHeight;
    if (rec) { S.log.push({ role, text, at: Date.now() }); S.log = S.log.slice(-40); }
  };
  S.log.slice(-12).forEach(m => addLog(m.role, m.text, false));
  const setMode = m => { S.mode = m; $$('.ngb-mode [data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m))); if (m !== 'bersama') select(m); save(); };
  $('.ngb-mode').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  setMode(S.mode);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !phone()) { e.preventDefault(); form.requestSubmit(); } });

  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const text = input.value.trim(); if (!text || sending) return;
    sending = true; $('.ngb-send').disabled = true; input.value = '';
    const mode = S.mode, who = mode === 'bersama' ? IDS : [mode];
    const turns = S.log.slice(-8).map(m => ({ role: m.role, text: m.text }));
    addLog('berta', text);
    who.forEach(w => { if (S.rumah[w].tidur) { S.rumah[w].tidur = false; } chars[w].rig.setState('think'); });
    const payload = { mode, text, turns, hour: new Date().getHours(), ingat: !$('.ngb-noremember').checked,
      rumah: { ...S.rumah, peristiwa: S.events.slice(-3) } };
    // "lagi mikir…": a typing row in the log + "…" over whoever is thinking, until the reply (or the fallback) arrives
    const typing = document.createElement('p'); typing.className = 'ngb-msg ngb-typing'; typing.setAttribute('role', 'status');
    const thinkers = who.map(w => WHO[w].short).join(' & ');
    typing.innerHTML = `<b>${esc(who.map(w => WHO[w].emoji).join(' '))} ${esc(thinkers)}</b><span class="ngb-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ngb-typing-t">lagi mikir…</span>`;
    log.append(typing); log.scrollTop = log.scrollHeight;
    who.forEach(w => { const c = chars[w]; c.sayEl.innerHTML = '<span class="ngb-dots" aria-hidden="true"><i></i><i></i><i></i></span>'; c.sayEl.classList.add('show'); clearTimeout(c.sayT); });
    modelTag.textContent = 'sedang mencari jawaban…';
    const slow = setTimeout(() => { const t = typing.querySelector('.ngb-typing-t'); if (t) t.textContent = 'masih mikir, sebentar ya…'; }, 7000);
    const stopTyping = () => { clearTimeout(slow); typing.remove(); who.forEach(w => { const c = chars[w]; if (c.sayEl.querySelector('.ngb-dots')) { c.sayEl.classList.remove('show'); c.sayEl.textContent = ''; } }); };
    let res = null;
    try {
      res = await api('ngobrol', payload);
      if (res && res.ok && res.jalur === 'live' && res.token) {
        modelTag.textContent = '🌊 ' + (res.nama || 'Live') + '…';
        { const t = typing.querySelector('.ngb-typing-t'); if (t) t.textContent = 'model utama lagi penuh, lewat jalur suara (agak lama)…'; }
        const raw = await liveTurn({ token: res.token, model: res.model, turns, text });
        res = await api('ngobrol.catat', { ...payload, raw, model: res.nama || res.model });
        if (res) res.model = res.model || '🌊 Live';
      }
    } catch (err) { res = { ok: false, error: String(err && err.message || err) }; }
    S.events = [];
    stopTyping();
    if (res && res.ok && res.balasan && res.balasan.length) {
      modelTag.textContent = res.jalur === 'live' ? '🌊 Live' : '⚡ ' + (res.model || '');
      for (const b of res.balasan) {
        const c = chars[b.siapa]; if (!c) continue;
        c.rig.setState('talk'); if (b.gerak) c.rig.fidget(b.gerak);
        addLog(b.siapa, b.teks);
        await bubble(b.siapa, b.teks);
        c.rig.setState(b.rasa === 'senang' || b.rasa === 'bangga' || b.rasa === 'jahil' ? 'happy' : 'idle');
        await sleep(350);
      }
      setTimeout(() => { IDS.forEach(w => chars[w].rig.state !== 'sleep' && chars[w].rig.setState('idle')); if (mode === 'bersama' && Math.random() < 0.35) duo.play(Math.random() < 0.5 ? 'sandar' : 'peluk'); }, 2500);
    } else {
      const w = mode === 'bersama' ? 'cegu' : mode;
      modelTag.textContent = res && res.error ? res.error : '';
      who.forEach(x => chars[x].rig.setState('idle'));
      const t = line('offline', w); addLog(w, t); await bubble(w, t);
    }
    $('.ngb-noremember').checked = false; sending = false; $('.ngb-send').disabled = false; save();
  });

  /* ---------- Buku Kenangan ---------- */
  const mem = $('.ngb-mem'), body = $('.ngb-mem-body'); let memData = null, memTab = 'bersama', armed = null;
  const renderMem = () => {
    $$('.ngb-mem-tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === memTab)));
    if (!memData) { body.innerHTML = '<p class="ngb-muted">Kenangan belum bisa dibuka sekarang.</p>'; return; }
    if (memTab === 'harian') {
      body.innerHTML = memData.harian.length ? `<ul class="ngb-diary">${memData.harian.slice().reverse().map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p class="ngb-muted">Buku harian masih kosong.</p>';
      return;
    }
    const bond = memTab !== 'bersama' ? (memData.index.bond || {})[memTab] : null;
    const notes = (memData.index.notes || []).filter(n => !n.forgotten && !n.archived && n.who === memTab).sort((a, b) => (b.pinned - a.pinned) || String(b.updated).localeCompare(String(a.updated)));
    body.innerHTML = (bond ? `<p class="ngb-bond">Ikatan <span class="ngb-bar"><span style="width:${clamp(bond.level || 10, 0, 100)}%"></span></span>${bond.panggilan ? ` · memanggilmu <b>${esc(bond.panggilan)}</b>` : ''}</p>` : '') +
      (notes.length ? notes.map(n => `<article class="ngb-note" data-id="${esc(n.id)}">
        <h3>${n.pinned ? '📌 ' : ''}${esc(n.title)}</h3><p class="ngb-muted">${esc(JENIS[n.jenis] || n.jenis)} · ${esc(String(n.updated || '').slice(0, 10))}</p>
        <p class="ngb-gist">${esc(n.gist)}</p><div class="ngb-full" hidden></div>
        <div class="ngb-row"><button type="button" class="ngb-btn" data-do="baca">Baca</button><button type="button" class="ngb-btn" data-do="pin">${n.pinned ? 'Lepas sematan' : 'Sematkan'}</button><button type="button" class="ngb-btn" data-do="lupa">Lupakan</button></div>
      </article>`).join('') : '<p class="ngb-muted">Belum ada kenangan di sini. Ngobrol dulu, nanti mereka ingat sendiri.</p>');
  };
  const loadMem = async () => {
    try { const r = await api('memori.daftar', {}); memData = r && r.ok ? r : null; } catch (_) { memData = null; }
    if (memData) $('.ngb-izin').checked = !!(memData.izin && memData.izin.ejakBolehLihat);
    renderMem();
  };
  const openMem = () => {
    mem.hidden = false; $('.ngb-mem-x').focus(); loadMem();
    if (!S.seenIntro) { S.seenIntro = true; save(); body.insertAdjacentHTML('beforebegin', `<p class="ngb-intro">Ngunguk dan Cegu sekarang mengingat obrolan kalian, disimpan di folder Drive aplikasi ini. Kamu bisa baca semuanya di sini dan menyuruh mereka melupakan apa saja. Obrolan diproses Gemini (versi gratis), jadi Google bisa memakainya untuk memperbaiki produknya; hindari menulis hal yang sangat rahasia.</p>`); }
  };
  $('.ngb-open-mem').addEventListener('click', openMem);
  $('.ngb-mem-x').addEventListener('click', () => { mem.hidden = true; $('.ngb-open-mem').focus(); });
  mem.addEventListener('keydown', e => { if (e.key === 'Escape') { mem.hidden = true; $('.ngb-open-mem').focus(); } });
  $('.ngb-mem-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { memTab = b.dataset.tab; renderMem(); } });
  $('.ngb-izin').addEventListener('change', e => api('memori.izin', { ejakBolehLihat: e.target.checked }).catch(() => {}));
  body.addEventListener('click', async e => {
    const b = e.target.closest('[data-do]'); if (!b) return;
    const art = b.closest('.ngb-note'), id = art.dataset.id, n = memData.index.notes.find(x => x.id === id);
    if (b.dataset.do === 'baca') { const full = art.querySelector('.ngb-full'); if (!full.hidden) { full.hidden = true; return; } const r = await api('memori.baca', { id }).catch(() => null); full.textContent = r && r.ok ? r.isi : 'Tidak terbuka.'; full.hidden = false; }
    if (b.dataset.do === 'pin') { await api('memori.sematkan', { id, on: !n.pinned }).catch(() => {}); loadMem(); }
    if (b.dataset.do === 'lupa') {
      if (armed !== id) { armed = id; b.textContent = 'Yakin? Ketuk lagi'; setTimeout(() => { if (armed === id) { armed = null; b.textContent = 'Lupakan'; } }, 4000); return; }
      armed = null; await api('memori.lupakan', { id }).catch(() => {}); loadMem();
    }
  });

  /* ---------- server state ---------- */
  renderMeters();
  const banner = $('.ngb-banner');
  api('ngobrol.versi', {}).then(v => {
    if (!v || !v.ok) {
      const e = String((v && v.error) || '');
      banner.innerHTML = /masuk|sesi|login|sign/i.test(e) ? `Masuk dulu (${esc(opts.signInLabel || 'halaman akun')}) supaya mereka bisa ngobrol sungguhan. Sementara ini mereka menjawab dari hafalan.${opts.signInHref ? ` <a href="${esc(opts.signInHref)}">Masuk</a>` : ''}`
        : /aksi.*tidak dikenal/i.test(e) ? 'Server belum punya file Ngobrol.gs (atau belum di-deploy versi baru). Sementara ini mereka menjawab dari hafalan.'
        : `Server belum bisa dihubungi${e ? ': ' + esc(e) : ''}. Sementara ini mereka menjawab dari hafalan.`;
      banner.hidden = false; return;
    }
    if (!v.aktif) { banner.textContent = 'Ngobrol sedang dimatikan di server.'; banner.hidden = false; }
    else if (v.engine && v.engine !== NG_ENGINE_VERSION) { banner.textContent = `Server perlu diperbarui (server ${v.engine}, aplikasi ${NG_ENGINE_VERSION}). Ejak: tempel Ngobrol.gs yang baru.`; banner.hidden = false; }
  }).catch(() => {});
  api('rumah.muat', {}).then(r => { if (r && r.ok && r.rumah && r.rumah.at > S.at && r.rumah.rumah) { S.rumah = freshState({ rumah: r.rumah.rumah }).rumah; S.at = r.rumah.at; decay(S, Date.now()); renderMeters(); } }).catch(() => {});
  api('ngobrol.rapikan', {}).catch(() => {});                       // tidy memory from the last visit, in the background
  const tick = setInterval(() => { decay(S, Date.now()); renderMeters(); IDS.forEach(w => { if (S.rumah[w].kenyang < 30 && Math.random() < 0.15 && !S.rumah[w].tidur) bubble(w, line('lapar', w)); }); }, 60000);

  return {
    destroy() { alive = false; cancelAnimationFrame(raf); clearInterval(tick); clearTimeout(syncT); save(); if (game) game.destroy(); if (scene) scene.dispose(); root.innerHTML = ''; root.classList.remove('ngb'); },
  };
}
