// ngobrol/engine.js — the pure heart of Ngobrol (no I/O). Runs in Node (tests), in the browser, and in Google Apps Script:
// tools/characters/release.mjs strips the `export ` keywords and joins this file with server.gas.js into server/Ngobrol.gs.
// Rules for this file: plain functions and constants only, every top-level name starts with `ng`/`NG_`, no imports, no Date.now()
// inside functions (time is always passed in), so the same code is testable and identical everywhere.

export const NG_ENGINE_VERSION = '1.0.0';

/* ---------------------------------------------------------------- models: the free-tier trickle
 * Order = preference (newest first). `jalur`: 'rest' (generateContent) or 'live' (Live API, browser WebSocket).
 * Limits read from AI Studio → Rate limit, project Fromodyssey, 2026-12-05; ids from the models list the same day.
 * Script Property AI_MODELS (same shape) overrides. Live (tested 5 Dec): replies only as AUDIO; we read its transcript. */
export const NG_MODELS_DEFAULT = [
  { nama: 'Gemini 4 Hydrogen', id: 'gemini-4-hydrogen', jalur: 'rest', rpm: 5, tpm: 250000, rpd: 20 },
  { nama: 'Gemini 3.8 Flash', id: 'gemini-3.8-flash', jalur: 'rest', rpm: 5, tpm: 250000, rpd: 20 },
  { nama: 'Gemini 3.6 Flash', id: 'gemini-3.6-flash', jalur: 'rest', rpm: 5, tpm: 250000, rpd: 20 },
  { nama: 'Gemini 3.5 Flash Lite', id: 'gemini-3.5-flash-lite', jalur: 'rest', rpm: 15, tpm: 250000, rpd: 500 },
  { nama: 'Gemini 3.1 Flash Lite', id: 'gemini-3.1-flash-lite', jalur: 'rest', rpm: 15, tpm: 250000, rpd: 500 },
  { nama: 'Gemini 3 Flash', id: 'gemini-3-flash-preview', jalur: 'rest', rpm: 5, tpm: 250000, rpd: 20 },
  { nama: 'Gemini 2.5 Flash Lite', id: 'gemini-2.5-flash-lite', jalur: 'rest', rpm: 10, tpm: 250000, rpd: 20 },
  { nama: 'Gemma 4 31B', id: 'gemma-4-31b-it', jalur: 'rest', rpm: 30, tpm: 16000, rpd: 14400, gemma: true },
  { nama: 'Gemma 4 26B', id: 'gemma-4-26b-a4b-it', jalur: 'rest', rpm: 30, tpm: 16000, rpd: 14400, gemma: true },
  { nama: 'Gemini 4 Live', id: 'gemini-4-live', jalur: 'live', rpm: 0, tpm: 65000, rpd: 0 },
  { nama: 'Gemini 3.8 Live', id: 'gemini-3.8-live', jalur: 'live', rpm: 0, tpm: 65000, rpd: 0 },
];
// Background jobs (memory tidy, router) only use models with a big daily allowance, so the small ones stay for replies.
export const NG_BACKGROUND_MIN_RPD = 100;

/** Turn a display name into the id Google most likely uses ("Gemini 4 Hydrogen" → "gemini-4-hydrogen"). Used when the model list is unavailable. */
export function ngGuessId(nama) { return String(nama).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, ''); }

/** Match the models list from Google (`[{name:'models/x', displayName:'X'}]`) to our names. Returns { [nama]: 'x' }. */
export function ngResolveIds(models, googleList) {
  const out = {};
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const byDisplay = {}, byId = {};
  for (const g of googleList || []) {
    const id = String(g.name || '').replace(/^models\//, '');
    if (!id) continue;
    const d = norm(g.displayName);
    // prefer the plain id (no -preview / -latest / dated variants) when several share a display name
    if (d && (!byDisplay[d] || id.length < byDisplay[d].length)) byDisplay[d] = id;
    byId[norm(id)] = id;
  }
  for (const m of models) {
    if (m.id) { out[m.nama] = m.id; continue; }
    const k = norm(m.nama);
    out[m.nama] = byDisplay[k] || byId[norm(ngGuessId(m.nama))] || null;
  }
  return out;
}

/** Usage book: { day, m: { [nama]: { d, min:[t...], tok:[[t,n]...], cool } } }. `day` is the Pacific date string (Google's reset). */
export function ngUsageFresh(u, day) {
  if (!u || typeof u !== 'object' || u.day !== day) return { day, m: {} };
  return u;
}
function ngSlot(u, nama) { return u.m[nama] || (u.m[nama] = { d: 0, min: [], tok: [], cool: 0 }); }
function ngTrim(s, now) {
  s.min = (s.min || []).filter(t => now - t < 60000);
  s.tok = (s.tok || []).filter(p => now - p[0] < 60000);
}

/** Can `model` take one more request of about `estTok` tokens right now? */
export function ngHasRoom(u, model, now, estTok) {
  const s = ngSlot(u, model.nama); ngTrim(s, now);
  if (s.cool && s.cool > now) return false;
  if (model.rpd && s.d >= model.rpd) return false;
  if (model.rpm && s.min.length >= model.rpm) return false;
  if (model.tpm && estTok) { const used = s.tok.reduce((a, p) => a + p[1], 0); if (used + estTok > model.tpm) return false; }
  return true;
}
export function ngRecord(u, model, now, tok) {
  const s = ngSlot(u, model.nama); ngTrim(s, now);
  s.d += 1; s.min.push(now); if (tok) s.tok.push([now, tok]);
}
/** A 429 from Google: per-day quota → cool until the next Pacific midnight; otherwise cool for retryMs (default 60 s). */
export function ngCool(u, model, now, info, nextResetAt) {
  const s = ngSlot(u, model.nama);
  if (info && info.daily) { s.cool = nextResetAt; if (model.rpd) s.d = Math.max(s.d, model.rpd); }
  else s.cool = now + Math.max(5000, Math.min(120000, (info && info.retryMs) || 60000));
}
/** Read a 429 body: is it the daily quota, and how long does Google ask us to wait? */
export function ngParse429(text) {
  const t = String(text || '');
  const daily = /PerDay|per day|requests_per_day|RPD|daily/i.test(t);
  let retryMs = 0; const m = t.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/) || t.match(/retry in (\d+(?:\.\d+)?)\s*s/i);
  if (m) retryMs = Math.ceil(parseFloat(m[1]) * 1000);
  return { daily, retryMs };
}

/** The ordered list to try. kind 'balas' = Berta's replies (REST newest first, then Live as floor); 'latar' = background (big-allowance REST only). */
export function ngChain(models, kind, u, now, estTok, ids) {
  const ok = m => !ids || ids[m.nama];
  if (kind === 'latar') return models.filter(m => m.jalur === 'rest' && (m.rpd || 0) >= NG_BACKGROUND_MIN_RPD && ok(m) && ngHasRoom(u, m, now, estTok));
  const rest = models.filter(m => m.jalur === 'rest' && ok(m) && ngHasRoom(u, m, now, estTok));
  const live = models.filter(m => m.jalur === 'live' && ok(m) && ngHasRoom(u, m, now, 0));
  return rest.concat(live);
}
export const ngEstTokens = text => Math.ceil(String(text || '').length / 3.5) + 400;

/* ---------------------------------------------------------------- memory: choosing context (the "boot") */
const NG_STOP = new Set(('yang dan di ke dari ini itu aku kamu kak dek ya yg gak nggak ga tidak bukan ada akan sudah udah lagi juga aja saja ' +
  'dong deh sih kok kan nih tuh banget bgt mau bisa jadi buat untuk sama dengan karena kalau kalo tapi terus trus atau apa siapa kapan ' +
  'gimana bagaimana kenapa mana the a an and or of to in on is are was it i you me my your we hehe wkwk haha oh eh hmm halo hai').split(' '));
export function ngWords(text) {
  return String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/).filter(w => w.length > 2 && !NG_STOP.has(w))
    .map(w => w.replace(/(nya|lah|kah|pun)$/, '')).filter(w => w.length > 2);
}
/**
 * Score every active note against the message (+ the last turns). Returns { ids, weak, scored }.
 * weak = the best match is thin, so a small model may be asked to choose (only when the index is big).
 */
export function ngPilih(index, text, turns, mode, now, max) {
  max = max || 4;
  const notes = ((index && index.notes) || []).filter(n => !n.archived && !n.forgotten);
  const q = ngWords(text), ctx = ngWords((turns || []).slice(-2).map(t => t.text).join(' '));
  const qs = new Set(q), cs = new Set(ctx);
  const scored = notes.map(n => {
    const hay = ngWords([n.title, n.gist, (n.tags || []).join(' '), n.id].join(' '));
    let s = 0;
    for (const w of hay) { if (qs.has(w)) s += 3; else if (cs.has(w)) s += 1; else for (const x of qs) if (x.length > 4 && (w.startsWith(x.slice(0, 5)) || x.startsWith(w.slice(0, 5)))) { s += 1.5; break; } }
    if (mode !== 'bersama' && n.who === mode) s += 1; else if (n.who === 'bersama') s += 0.5;
    const ageDays = n.updated ? (now - Date.parse(n.updated)) / 86400000 : 60;
    s += Math.max(0, 1.2 - ageDays / 30);           // recent notes a little higher
    s += Math.min(1, (n.hits || 0) / 20);
    return { id: n.id, s, pinned: !!n.pinned };
  }).sort((a, b) => b.s - a.s);
  const pinned = scored.filter(x => x.pinned).slice(0, 2).map(x => x.id);
  const picked = scored.filter(x => !x.pinned && x.s >= 3).slice(0, max).map(x => x.id);
  const best = scored.filter(x => !x.pinned)[0];
  return { ids: pinned.concat(picked), weak: !best || best.s < 4, scored };
}

/* ---------------------------------------------------------------- the prompt */
export const NG_MOVES = { ngunguk: ['wiggle', 'spin', 'peek', 'raspberry', 'tailflick', 'bounce', 'cheer', 'clap', 'dance', 'shake'],
  cegu: ['nod', 'slowblink', 'tilt', 'wag', 'whisper', 'paw', 'cheer', 'clap', 'shake'] };
export const NG_RASA = ['senang', 'jahil', 'tenang', 'peduli', 'penasaran', 'ngantuk', 'sedih', 'bangga', 'kaget'];

function ngMeter(v, words) { v = Number(v); if (!(v >= 0)) return null; return v < 30 ? words[0] : v < 65 ? words[1] : words[2]; }
export function ngBodyLine(rumah) {
  if (!rumah) return '';
  const parts = [];
  for (const who of ['ngunguk', 'cegu']) {
    const r = rumah[who]; if (!r) continue;
    const b = [ngMeter(r.kenyang, ['lapar', 'agak lapar', 'kenyang']), ngMeter(r.bersih, ['kotor', 'lumayan bersih', 'wangi habis mandi']),
      ngMeter(r.senang, ['murung', 'biasa', 'senang']), ngMeter(r.energi, ['ngantuk berat', 'agak ngantuk', 'segar'])].filter(Boolean);
    if (b.length) parts.push(`${who === 'ngunguk' ? 'Ngunguk' : 'Cegu'}: ${b.join(', ')}`);
  }
  const ev = Array.isArray(rumah.peristiwa) ? rumah.peristiwa.slice(-3) : [];
  return parts.join(' · ') + (ev.length ? ' · Barusan: ' + ev.join('; ') : '');
}
function ngPartOf(hour) { return hour < 4 ? 'tengah malam' : hour < 10 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam'; }

/**
 * System instruction for one reply. soul = soul.json; notes = [{id,title,who,jenis,isi}]; mem = {bond, harian[]}.
 */
export function ngSystem(soul, mode, notes, mem, rumah, hour, call) {
  call = call || 'Berta';
  const fill = s => String(s || '').split('{call}').join(call);
  const who = mode === 'bersama' ? ['ngunguk', 'cegu'] : [mode];
  const out = [fill(soul.readme)];
  for (const w of who) out.push(fill(soul.persona[w]));
  if (mode === 'bersama') out.push(fill(soul.bersama));
  const bond = (mem && mem.bond) || {};
  const b = who.map(w => { const x = bond[w] || {}; return `${w}: ikatan ${x.level || 10}/100${x.panggilan ? `, memanggil dia "${x.panggilan}"` : ''}`; }).join(' · ');
  out.push('## Sekarang\n' + [`Yang bicara: ${mode === 'bersama' ? 'Ngunguk dan Cegu' : mode}`, `Waktu: ${ngPartOf(hour)} (jam ${hour})`, b,
    ngBodyLine(rumah) ? 'Badan: ' + ngBodyLine(rumah) : ''].filter(Boolean).join('\n'));
  if (mem && mem.harian && mem.harian.length) out.push('## Buku harian terakhir\n' + mem.harian.slice(-3).map(l => '- ' + l).join('\n'));
  if (notes && notes.length) out.push('## Yang kalian ingat (pakai bila nyambung, jangan dibacakan)\n' + notes.map(n => `### ${n.title} (${n.jenis}, ${n.who})\n${n.isi}`).join('\n\n'));
  out.push('## Format\nBalas HANYA JSON: {"balasan":[{"siapa":"ngunguk|cegu","teks":"…","gerak":"…","rasa":"…"}],"ingat":[{"jenis":"tentang-berta|kita|diri|cerita","who":"ngunguk|cegu|bersama","isi":"…"}]}.' +
    ` gerak Ngunguk: ${NG_MOVES.ngunguk.join(', ')}. gerak Cegu: ${NG_MOVES.cegu.join(', ')}. rasa: ${NG_RASA.join(', ')}. "ingat" boleh kosong.`);
  return out.join('\n\n');
}

/** Extra instruction for the Live floor: it speaks, we read the transcript, so no JSON — one line per bubble with the speaker. */
export const NG_LIVE_FORMAT = '## Format (suara)\nJangan JSON. Jawab dengan kalimat biasa, satu baris per gelembung, setiap baris diawali "Ngunguk:" atau "Cegu:". Maksimal 4 baris.';

/** responseSchema for generateContent (Gemini JSON mode). */
export function ngSchema() {
  return {
    type: 'OBJECT',
    properties: {
      balasan: { type: 'ARRAY', items: { type: 'OBJECT', properties: { siapa: { type: 'STRING', enum: ['ngunguk', 'cegu'] }, teks: { type: 'STRING' }, gerak: { type: 'STRING', enum: NG_MOVES.ngunguk.concat(NG_MOVES.cegu.filter(m => !NG_MOVES.ngunguk.includes(m))) }, rasa: { type: 'STRING', enum: NG_RASA } }, required: ['siapa', 'teks'] } },
      ingat: { type: 'ARRAY', items: { type: 'OBJECT', properties: { jenis: { type: 'STRING', enum: ['tentang-berta', 'kita', 'diri', 'cerita'] }, who: { type: 'STRING', enum: ['ngunguk', 'cegu', 'bersama'] }, isi: { type: 'STRING' } }, required: ['jenis', 'isi'] } },
    },
    required: ['balasan'],
  };
}

/** Pull a JSON object out of text that may have ``` fences or chatter around it. */
export function ngLooseJSON(text) {
  const t = String(text || '').trim();
  try { return JSON.parse(t); } catch (_) {}
  const f = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (f) { try { return JSON.parse(f[1]); } catch (_) {} }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (_) {} }
  return null;
}

/** Make any model answer safe to show: right speakers, short, known moves. Plain text (no JSON) becomes bubbles. */
export function ngCleanReply(raw, mode, text) {
  let obj = typeof raw === 'string' ? ngLooseJSON(raw) : raw;
  if (!obj || !Array.isArray(obj.balasan)) {
    const plain = String(typeof raw === 'string' ? raw : text || '').replace(/[{}[\]"]/g, '').replace(/\s*((?:dedek |kakak )?(?:ngunguk|cegu)\s*:)/gi, '\n$1').trim();
    const first = mode === 'cegu' ? 'cegu' : 'ngunguk';
    const lines = plain ? plain.split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 4) : [];
    obj = { balasan: lines.map((t, i) => {
      const m = t.match(/^(?:dedek\s+|kakak\s+)?(ngunguk|cegu)\s*[:：-]\s*(.*)$/i);
      return m ? { siapa: m[1].toLowerCase(), teks: m[2] } : { siapa: mode === 'bersama' ? (i % 2 ? 'cegu' : 'ngunguk') : first, teks: t };
    }), ingat: [] };
  }
  const allowed = mode === 'bersama' ? ['ngunguk', 'cegu'] : [mode];
  const balasan = obj.balasan.map(b => {
    let siapa = String(b.siapa || '').toLowerCase(); if (!allowed.includes(siapa)) siapa = allowed[0];
    let teks = String(b.teks || '').replace(/\s+/g, ' ').trim(); if (teks.length > 320) teks = teks.slice(0, 317).replace(/\s+\S*$/, '') + '…';
    const gerak = NG_MOVES[siapa].includes(b.gerak) ? b.gerak : (siapa === 'cegu' ? 'nod' : 'bounce');
    const rasa = NG_RASA.includes(b.rasa) ? b.rasa : 'senang';
    return { siapa, teks, gerak, rasa };
  }).filter(b => b.teks).slice(0, 4);
  const ingat = (Array.isArray(obj.ingat) ? obj.ingat : []).map(i => ({
    jenis: ['tentang-berta', 'kita', 'diri', 'cerita'].includes(i.jenis) ? i.jenis : 'kita',
    who: ['ngunguk', 'cegu', 'bersama'].includes(i.who) ? i.who : (mode === 'bersama' ? 'bersama' : mode),
    isi: String(i.isi || '').trim().slice(0, 400),
  })).filter(i => i.isi.length > 8).slice(0, 4);
  return { balasan, ingat };
}

/* ---------------------------------------------------------------- memory: the tidy (the "end-of-task ritual") */
export const NG_CAP = { notes: 60, chars: 1200, gist: 140, harian: 140 };
export function ngSlug(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }
export function ngIndexFresh(index) {
  const i = index && typeof index === 'object' ? index : {};
  return { v: 1, updated: i.updated || null, bond: i.bond || { ngunguk: { level: 10 }, cegu: { level: 10 } }, notes: Array.isArray(i.notes) ? i.notes : [] };
}

/** Prompt for the tidy: the queue, the notes it may touch, the index (titles only). */
export function ngTidyPrompt(soul, queue, notes, index) {
  const idx = ngIndexFresh(index);
  return [soul.memori,
    '## Indeks (aktif)\n' + idx.notes.filter(n => !n.archived && !n.forgotten).map(n => `- ${n.id} · ${n.jenis} · ${n.who} · ${n.title}: ${n.gist}`).join('\n'),
    '## forgotten (jangan dibuat ulang)\n' + idx.notes.filter(n => n.forgotten).map(n => `- ${n.id}: ${n.title}`).join('\n'),
    '## Catatan yang mungkin diubah\n' + notes.map(n => `### ${n.id}\n${n.isi}`).join('\n\n'),
    '## Antrian\n' + queue.map(q => `- [${q.at}] ${q.jenis} · ${q.who}: ${q.isi}`).join('\n'),
    '## Format\nBalas HANYA JSON: {"patches":[{"op":"tulis","id":"…","title":"…","who":"ngunguk|cegu|bersama","jenis":"tentang-berta|kita|diri|cerita","tags":["…"],"gist":"…","isi":"…"},{"op":"arsip","id":"…"},{"op":"ikatan","who":"ngunguk|cegu","delta":1,"panggilan":"…"},{"op":"harian","who":"ngunguk|cegu","teks":"…"}]}',
  ].join('\n\n');
}

/**
 * Validate and apply tidy patches. Pure: returns what to write.
 * index: INDEX.json; patches: from the model; nowIso: timestamp string.
 * → { index, writes: {id: isi}, archive: [id], harian: [{who,teks}], rejected: [{patch, why}] }
 */
export function ngApplyPatches(index, patches, nowIso) {
  const idx = ngIndexFresh(JSON.parse(JSON.stringify(index || {})));
  const writes = {}, archive = [], harian = [], rejected = [];
  const forgotten = idx.notes.filter(n => n.forgotten);
  const forgottenIds = new Set(forgotten.map(n => n.id));
  const forgottenWords = forgotten.map(n => new Set(ngWords(n.title + ' ' + (n.gist || ''))));
  const resembles = (title, gist) => { const w = ngWords(title + ' ' + gist); return forgottenWords.some(f => { const hit = w.filter(x => f.has(x)).length; return hit >= 3 || (f.size && hit / f.size > 0.6); }); };
  for (const p of Array.isArray(patches) ? patches : []) {
    if (!p || typeof p !== 'object') { rejected.push({ patch: p, why: 'bukan objek' }); continue; }
    if (p.op === 'tulis') {
      const jenis = ['tentang-berta', 'kita', 'diri', 'cerita'].includes(p.jenis) ? p.jenis : null;
      const who = ['ngunguk', 'cegu', 'bersama'].includes(p.who) ? p.who : null;
      let id = ngSlug(p.id || ''); if (jenis && id && !id.startsWith(jenis)) id = ngSlug(jenis + '-' + id);
      const isi = String(p.isi || '').trim(), title = String(p.title || '').trim().slice(0, 80);
      if (!jenis || !who || !id || !isi || !title) { rejected.push({ patch: p, why: 'kolom kurang' }); continue; }
      if (forgottenIds.has(id) || resembles(title, p.gist || '')) { rejected.push({ patch: p, why: 'topik sudah dilupakan' }); continue; }
      if (isi.length > NG_CAP.chars) { rejected.push({ patch: p, why: `terlalu panjang (${isi.length})` }); continue; }
      const gist = String(p.gist || isi).replace(/\s+/g, ' ').slice(0, NG_CAP.gist);
      const tags = (Array.isArray(p.tags) ? p.tags : []).map(ngSlug).filter(Boolean).slice(0, 8);
      let row = idx.notes.find(n => n.id === id);
      if (!row && idx.notes.filter(n => !n.archived && !n.forgotten).length >= NG_CAP.notes) { rejected.push({ patch: p, why: 'indeks penuh; gabungkan dulu' }); continue; }
      if (!row) { row = { id, hits: 0, pinned: false, archived: false, forgotten: false }; idx.notes.push(row); }
      Object.assign(row, { title, who, jenis, tags, gist, updated: nowIso, chars: isi.length, archived: false });
      writes[id] = isi;
    } else if (p.op === 'arsip') {
      const row = idx.notes.find(n => n.id === p.id);
      if (!row || row.pinned) { rejected.push({ patch: p, why: row ? 'disematkan' : 'tidak ada' }); continue; }
      row.archived = true; row.updated = nowIso; archive.push(row.id);
    } else if (p.op === 'ikatan') {
      if (!['ngunguk', 'cegu'].includes(p.who)) { rejected.push({ patch: p, why: 'siapa?' }); continue; }
      const d = Math.max(-2, Math.min(5, Math.round(Number(p.delta) || 0)));
      const b = idx.bond[p.who] || (idx.bond[p.who] = { level: 10 });
      b.level = Math.max(0, Math.min(100, (b.level || 10) + d)); b.terakhir = nowIso;
      if (p.panggilan) b.panggilan = String(p.panggilan).slice(0, 30);
    } else if (p.op === 'harian') {
      if (!['ngunguk', 'cegu'].includes(p.who) || !p.teks) { rejected.push({ patch: p, why: 'harian kurang' }); continue; }
      harian.push({ who: p.who, teks: String(p.teks).replace(/\s+/g, ' ').slice(0, NG_CAP.harian) });
    } else rejected.push({ patch: p, why: 'op tidak dikenal' });
  }
  idx.updated = nowIso;
  return { index: idx, writes, archive, harian, rejected };
}

/** Pure helpers for Buku Kenangan actions. */
export function ngForget(index, id, nowIso) {
  const idx = ngIndexFresh(index); const row = idx.notes.find(n => n.id === id);
  if (row) { row.forgotten = true; row.archived = true; row.pinned = false; row.updated = nowIso; }
  return { index: idx, ok: !!row };
}
export function ngPin(index, id, on, nowIso) {
  const idx = ngIndexFresh(index); const row = idx.notes.find(n => n.id === id);
  if (row && !row.forgotten) { row.pinned = !!on; row.updated = nowIso; }
  return { index: idx, ok: !!row && !row.forgotten };
}
/** What Pawon may see: diri + kita (+ cerita) always; tentang-berta only when she allowed it. */
export function ngForPawon(index, izin) {
  const idx = ngIndexFresh(index);
  const ok = n => !n.forgotten && (n.jenis !== 'tentang-berta' || (izin && izin.ejakBolehLihat));
  return { bond: idx.bond, notes: idx.notes.filter(ok).map(n => ({ id: n.id, title: n.title, who: n.who, jenis: n.jenis, gist: n.gist, updated: n.updated, archived: n.archived })) };
}
