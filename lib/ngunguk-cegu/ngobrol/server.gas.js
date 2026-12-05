// ngobrol/server.gas.js — the Google Apps Script side of Ngobrol (I/O only; the logic is in engine.js).
// Built into server/Ngobrol.gs by tools/characters/release.mjs (engine.js + this file). Paste that file as a SECOND script file
// ("Ngobrol") next to the app's Code.gs. Code.gs needs two hooks (fromodyssey Code.gs v4 has them):
//   before auth:   if (action.indexOf('jembatan.') === 0 && typeof ngobrolJembatan_ === 'function') return out_(ngobrolJembatan_(req));
//   default case:  if (typeof ngobrolRoute_ === 'function') { var r = ngobrolRoute_(action, req, who); if (r) return out_(r); }
// Script Properties: GEMINI_API_KEY, NGOBROL_AKTIF = ya; optional AI_MODELS (JSON override), NG_SOUL_URL, NG_CALL (default Berta),
// PAWON_BRIDGE_KEY (made by buatKunciJembatan). Memory lives in Drive: <ROOT>/99 Sistem/ngunguk-cegu/.
// Uses ROOT_ID, SYS_NAME and safeEq_ from Code.gs.

var NG_API = 'https://generativelanguage.googleapis.com/v1beta/';
var NG_SOUL_URLS = ['https://alberta.sokola.org/lib/ngunguk-cegu/soul/soul.json',
  'https://sambeltempoyak.github.io/fromodyssey/lib/ngunguk-cegu/soul/soul.json'];
var NG_TZ = 'Asia/Jakarta';
var NG_DAY_CAP = 150, NG_MIN_CAP = 10, NG_TEXT_MAX = 1000, NG_IDLE_MS = 15 * 60000;

/* ---------- small helpers ---------- */
function ngProps_() { return PropertiesService.getScriptProperties(); }
function ngNowIso_() { return new Date().toISOString(); }
function ngToday_() { return Utilities.formatDate(new Date(), NG_TZ, 'yyyy-MM-dd'); }
function ngPacificDay_(now) { return Utilities.formatDate(new Date(now), 'America/Los_Angeles', 'yyyy-MM-dd'); }
function ngNextPacificMidnight_(now) {
  var hms = Utilities.formatDate(new Date(now), 'America/Los_Angeles', 'HH:mm:ss').split(':').map(Number);
  return now + (86400 - (hms[0] * 3600 + hms[1] * 60 + hms[2])) * 1000 + 5000;
}
function ngJSON_(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function ngKey_() { var k = ngProps_().getProperty('GEMINI_API_KEY'); if (!k) throw new Error('GEMINI_API_KEY belum diisi di Script Properties'); return k; }
function ngAktif_() { return String(ngProps_().getProperty('NGOBROL_AKTIF') || '').toLowerCase() === 'ya'; }
function ngCall_() { return ngProps_().getProperty('NG_CALL') || 'Berta'; }

/* ---------- Drive store: <ROOT>/99 Sistem/ngunguk-cegu/<sub>/<name> ---------- */
function ngChild_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function ngBase_() {
  var root = DriveApp.getFolderById(ROOT_ID);
  return ngChild_(ngChild_(root, typeof SYS_NAME === 'string' ? SYS_NAME : '99 Sistem'), 'ngunguk-cegu');
}
function ngDir_(sub) {
  var f = ngBase_();
  String(sub || '').split('/').filter(String).forEach(function (p) { f = ngChild_(f, p); });
  return f;
}
function ngFile_(sub, name) { var it = ngDir_(sub).getFilesByName(name); return it.hasNext() ? it.next() : null; }
function ngRead_(sub, name) { var f = ngFile_(sub, name); return f ? f.getBlob().getDataAsString('UTF-8') : null; }
function ngWrite_(sub, name, text) {
  var f = ngFile_(sub, name), mime = /\.json$/.test(name) ? 'application/json' : 'text/plain';
  if (f) f.setContent(text); else ngDir_(sub).createFile(name, text, mime);
}
function ngAppend_(sub, name, line) { var old = ngRead_(sub, name) || ''; ngWrite_(sub, name, old + line + '\n'); }

function ngIndex_() {
  var c = CacheService.getScriptCache(), hit = c.get('ng.index');
  if (hit) return ngIndexFresh(ngJSON_(hit, {}));
  var idx = ngIndexFresh(ngJSON_(ngRead_('', 'INDEX.json'), {}));
  try { c.put('ng.index', JSON.stringify(idx), 300); } catch (e) {}
  return idx;
}
function ngSaveIndex_(idx) {
  var s = JSON.stringify(idx, null, 1);
  ngWrite_('', 'INDEX.json', s);
  try { CacheService.getScriptCache().put('ng.index', s, 300); } catch (e) {}
}
function ngNoteText_(id) { return ngRead_('catatan', id + '.md') || ngRead_('catatan/arsip', id + '.md') || ''; }
function ngHarian_(n) {
  var t = ngRead_('buku-harian', ngToday_().slice(0, 7) + '.md') || '';
  return t.split('\n').filter(function (l) { return /^- /.test(l); }).map(function (l) { return l.slice(2); }).slice(-(n || 3));
}

/* ---------- soul (from the app's public site, cached 6 h) ---------- */
function ngSoul_() {
  var c = CacheService.getScriptCache(), hit = c.get('ng.soul');
  if (hit) return JSON.parse(hit);
  var urls = [ngProps_().getProperty('NG_SOUL_URL')].concat(NG_SOUL_URLS).filter(String);
  for (var i = 0; i < urls.length; i++) {
    try {
      var r = UrlFetchApp.fetch(urls[i] + '?t=' + Date.now(), { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) {
        var s = JSON.parse(r.getContentText());
        if (s && s.readme && s.persona) { try { c.put('ng.soul', JSON.stringify(s), 21600); } catch (e) {} return s; }
      }
    } catch (e) {}
  }
  throw new Error('Jiwa (soul.json) tidak terbaca dari situs aplikasi');
}

/* ---------- models: list, ids, usage book, trickle ---------- */
function ngModels_() {
  var o = ngJSON_(ngProps_().getProperty('AI_MODELS'), null);
  return Array.isArray(o) && o.length ? o : NG_MODELS_DEFAULT;
}
function ngIds_(models) {
  var p = ngProps_(), saved = ngJSON_(p.getProperty('NG_IDS'), null);
  if (models.every(function (m) { return m.id; })) { var fixed = {}; models.forEach(function (m) { fixed[m.nama] = m.id; }); return fixed; }
  if (saved && saved.at && Date.now() - saved.at < 86400000 && saved.n === models.length) return saved.map;
  var list = [];
  try {
    var r = UrlFetchApp.fetch(NG_API + 'models?pageSize=1000', { headers: { 'x-goog-api-key': ngKey_() }, muteHttpExceptions: true });
    if (r.getResponseCode() === 200) list = JSON.parse(r.getContentText()).models || [];
  } catch (e) {}
  var map = ngResolveIds(models, list);
  if (!list.length) models.forEach(function (m) { if (!map[m.nama]) map[m.nama] = ngGuessId(m.nama); });   // offline: best guess
  p.setProperty('NG_IDS', JSON.stringify({ at: Date.now(), n: models.length, map: map }));
  return map;
}
function ngUsage_(now) { return ngUsageFresh(ngJSON_(ngProps_().getProperty('NG_USAGE'), null), ngPacificDay_(now)); }
function ngSaveUsage_(u) { ngProps_().setProperty('NG_USAGE', JSON.stringify(u)); }
function ngLocked_(fn) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/** One REST call with a fallback ladder for models that refuse JSON mode / system text / thinking config. */
function ngGenerate_(model, id, system, contents, schema) {
  var key = ngKey_();
  var tries = [];
  if (!model.gemma) {
    tries.push({ systemInstruction: { parts: [{ text: system }] }, generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json', responseSchema: schema, thinkingConfig: { thinkingLevel: 'low' } } });
    tries.push({ systemInstruction: { parts: [{ text: system }] }, generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json', responseSchema: schema } });
    tries.push({ systemInstruction: { parts: [{ text: system }] }, generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json' } });
  }
  // folded: system text in the first user turn, plain text out (Gemma and anything that refuses the above)
  var folded = JSON.parse(JSON.stringify(contents));
  folded[0].parts[0].text = system + '\n\n---\n\n' + folded[0].parts[0].text;
  tries.push({ contents: folded, generationConfig: { temperature: 0.9, maxOutputTokens: 1024 } });
  var last = null;
  for (var i = 0; i < tries.length; i++) {
    var t = tries[i], body = { contents: t.contents || contents, generationConfig: t.generationConfig };
    if (t.systemInstruction) body.systemInstruction = t.systemInstruction;
    var r = UrlFetchApp.fetch(NG_API + 'models/' + id + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true,
    });
    var code = r.getResponseCode(), txt = r.getContentText();
    last = { ok: false, status: code, body: txt };
    if (code === 400 && i < tries.length - 1) continue;     // try a simpler request on the same model
    if (code !== 200) return last;
    var j = ngJSON_(txt, {}), cand = (j.candidates || [])[0];
    var text = cand && cand.content && cand.content.parts ? cand.content.parts.map(function (p) { return p.thought ? '' : (p.text || ''); }).join('') : '';
    var usage = j.usageMetadata || {};
    return { ok: !!text, status: code, text: text, tokens: usage.totalTokenCount || 0, body: text ? '' : txt };
  }
  return last;
}

/**
 * The trickle. kind 'balas' | 'latar'. call(model, id) → {ok, status, body, tokens}.
 * Returns {ok, res, model} or {live: model, id} when only Live is left, or {ok:false, sibuk:true}.
 */
function ngTrickle_(kind, estTok, call) {
  var models = ngModels_(), ids = ngIds_(models), tried = {};
  for (var guard = 0; guard < 14; guard++) {
    var now = Date.now();
    var pick = ngLocked_(function () {
      var u = ngUsage_(now);
      var chain = ngChain(models, kind, u, now, estTok, ids).filter(function (m) { return !tried[m.nama]; });
      var m = chain[0]; if (!m) return null;
      if (m.jalur === 'live') return m;
      ngRecord(u, m, now, estTok); ngSaveUsage_(u);        // reserve before calling, like Lumbung
      return m;
    });
    if (!pick) return { ok: false, sibuk: true };
    if (pick.jalur === 'live') return { live: pick, id: ids[pick.nama] };
    tried[pick.nama] = true;
    var res = call(pick, ids[pick.nama]);
    if (res.ok) return { ok: true, res: res, model: pick };
    if (res.status === 429) {
      var info = ngParse429(res.body);
      ngLocked_(function () { var u = ngUsage_(Date.now()); ngCool(u, pick, Date.now(), info, ngNextPacificMidnight_(Date.now())); ngSaveUsage_(u); });
    } else if (res.status === 404) {
      ngProps_().deleteProperty('NG_IDS');                  // the id changed: look it up again next time
    } else if (res.status >= 500) {
      Utilities.sleep(800);
      var again = call(pick, ids[pick.nama]);
      if (again.ok) return { ok: true, res: again, model: pick };
    }
  }
  return { ok: false, sibuk: true };
}

/* ---------- daily guard for the whole feature ---------- */
function ngGuard_() {
  return ngLocked_(function () {
    var now = Date.now(), p = ngProps_(), g = ngJSON_(p.getProperty('NG_GUARD'), {});
    var day = ngToday_(); if (g.day !== day) g = { day: day, n: 0, min: [] };
    g.min = (g.min || []).filter(function (t) { return now - t < 60000; });
    if (g.n >= NG_DAY_CAP) return 'Hari ini sudah banyak sekali ngobrolnya. Besok lagi ya.';
    if (g.min.length >= NG_MIN_CAP) return 'Pelan-pelan, mereka masih mikir.';
    g.n++; g.min.push(now); g.last = now; p.setProperty('NG_GUARD', JSON.stringify(g));
    return '';
  });
}

/* ---------- building one reply ---------- */
function ngContents_(turns, text) {
  var c = [];
  (turns || []).slice(-8).forEach(function (t) {
    var role = t.role === 'berta' || t.role === 'user' ? 'user' : 'model';
    var who = t.role === 'ngunguk' ? 'Ngunguk: ' : t.role === 'cegu' ? 'Cegu: ' : '';
    var txt = String(t.text || '').slice(0, 600); if (!txt) return;
    if (c.length && c[c.length - 1].role === role) c[c.length - 1].parts[0].text += '\n' + who + txt;
    else c.push({ role: role, parts: [{ text: who + txt }] });
  });
  if (c.length && c[0].role === 'model') c.unshift({ role: 'user', parts: [{ text: '(lanjut ngobrol)' }] });
  if (c.length && c[c.length - 1].role === 'user') c[c.length - 1].parts[0].text += '\n' + text;
  else c.push({ role: 'user', parts: [{ text: text }] });
  return c;
}
function ngPrepare_(req) {
  var mode = ['ngunguk', 'cegu', 'bersama'].indexOf(req.mode) >= 0 ? req.mode : 'bersama';
  var text = String(req.text || '').trim().slice(0, NG_TEXT_MAX);
  var soul = ngSoul_(), idx = ngIndex_(), now = Date.now();
  var pick = ngPilih(idx, text, req.turns, mode, now, 4);
  var notes = pick.ids.map(function (id) {
    var n = idx.notes.filter(function (x) { return x.id === id; })[0];
    return n ? { id: id, title: n.title, who: n.who, jenis: n.jenis, isi: ngNoteText_(id) } : null;
  }).filter(Boolean);
  var hour = Number(req.hour); if (!(hour >= 0 && hour < 24)) hour = Number(Utilities.formatDate(new Date(), NG_TZ, 'H'));
  var system = ngSystem(soul, mode, notes, { bond: idx.bond, harian: ngHarian_(3) }, req.rumah, hour, ngCall_());
  return { mode: mode, text: text, system: system, contents: ngContents_(req.turns, text), notes: pick.ids };
}
function ngKeep_(mode, text, clean, modelName, ingat) {
  var now = ngNowIso_();
  ngAppend_('obrolan', ngToday_() + '.jsonl', JSON.stringify({ at: now, mode: mode, berta: text, balasan: clean.balasan, model: modelName, ingat: ingat !== false }));
  if (ingat !== false && clean.ingat.length) {
    var q = ngJSON_(ngRead_('', 'antrian.json'), []);
    clean.ingat.forEach(function (i) { q.push({ at: now, jenis: i.jenis, who: i.who, isi: i.isi }); });
    ngWrite_('', 'antrian.json', JSON.stringify(q.slice(-80), null, 1));
  }
}

/* ---------- Live floor: a one-use token so the browser can open the WebSocket ---------- */
function ngLiveToken_(id, system) {
  var exp = new Date(Date.now() + 10 * 60000).toISOString(), start = new Date(Date.now() + 60000).toISOString();
  var r = UrlFetchApp.fetch(NG_API + 'auth_tokens', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': ngKey_() }, muteHttpExceptions: true,
    payload: JSON.stringify({ uses: 1, expireTime: exp, newSessionExpireTime: start,
      // REST name of the constraint is bidiGenerateContentSetup (tested 5 Dec 2026); Live models answer only in AUDIO, so we ask for the transcript.
      bidiGenerateContentSetup: { model: 'models/' + id, generationConfig: { responseModalities: ['AUDIO'] },
        systemInstruction: { parts: [{ text: system.replace(/## Format\n[\s\S]*$/, '') + '\n\n' + NG_LIVE_FORMAT }] }, outputAudioTranscription: {} } }),
  });
  if (r.getResponseCode() !== 200) return null;
  return (JSON.parse(r.getContentText()) || {}).name || null;
}

/* ---------- the tidy ---------- */
function ngTidy_(force) {
  var q = ngJSON_(ngRead_('', 'antrian.json'), []);
  if (!q.length) return { ok: true, kosong: true };
  var g = ngJSON_(ngProps_().getProperty('NG_GUARD'), {});
  if (!force && g.last && Date.now() - g.last < NG_IDLE_MS) return { ok: true, tunggu: true };
  var soul = ngSoul_(), idx = ngIndex_();
  var pick = ngPilih(idx, q.map(function (x) { return x.isi; }).join(' '), [], 'bersama', Date.now(), 6);
  var notes = pick.ids.map(function (id) { return { id: id, isi: ngNoteText_(id) }; });
  var prompt = ngTidyPrompt(soul, q, notes, idx);
  var contents = [{ role: 'user', parts: [{ text: 'Rapikan antrian ingatan ini.' }] }];
  var schema = { type: 'OBJECT', properties: { patches: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    op: { type: 'STRING' }, id: { type: 'STRING' }, title: { type: 'STRING' }, who: { type: 'STRING' }, jenis: { type: 'STRING' },
    tags: { type: 'ARRAY', items: { type: 'STRING' } }, gist: { type: 'STRING' }, isi: { type: 'STRING' }, delta: { type: 'NUMBER' },
    panggilan: { type: 'STRING' }, teks: { type: 'STRING' } }, required: ['op'] } } }, required: ['patches'] };
  var run = ngTrickle_('latar', ngEstTokens(prompt), function (m, id) { return ngGenerate_(m, id, prompt, contents, schema); });
  if (!run.ok) return { ok: false, sibuk: true };
  var obj = ngLooseJSON(run.res.text) || {};
  var nowIso = ngNowIso_(), applied = ngApplyPatches(idx, obj.patches, nowIso);
  Object.keys(applied.writes).forEach(function (id) { ngWrite_('catatan', id + '.md', applied.writes[id]); });
  applied.archive.forEach(function (id) {
    var f = ngFile_('catatan', id + '.md'); if (f) f.moveTo(ngDir_('catatan/arsip'));
  });
  var month = ngToday_().slice(0, 7);
  applied.harian.forEach(function (h) { ngAppend_('buku-harian', month + '.md', '- ' + ngToday_().slice(5) + ' · ' + (h.who === 'cegu' ? 'Cegu' : 'Ngunguk') + ' · ' + h.teks); });
  ngSaveIndex_(applied.index);
  if (applied.rejected.length) {
    var bad = ngJSON_(ngRead_('', 'antrian-gagal.json'), []);
    ngWrite_('', 'antrian-gagal.json', JSON.stringify(bad.concat(applied.rejected.map(function (r) { return { at: nowIso, why: r.why, patch: r.patch }; })).slice(-100), null, 1));
  }
  ngWrite_('', 'antrian.json', '[]');
  return { ok: true, ditulis: Object.keys(applied.writes).length, diarsip: applied.archive.length, ditolak: applied.rejected.length, model: run.model.nama };
}

/* ---------- routes ---------- */
function ngobrolRoute_(action, req, who) {
  if (action.indexOf('ngobrol') !== 0 && action.indexOf('memori.') !== 0 && action.indexOf('rumah.') !== 0) return null;
  if (action === 'ngobrol.versi') {
    var sv = null; try { sv = ngSoul_().version; } catch (e) {}
    return { ok: true, engine: NG_ENGINE_VERSION, soul: sv, aktif: ngAktif_(), kunci: !!ngProps_().getProperty('GEMINI_API_KEY') };
  }
  if (action === 'ngobrol' || action === 'ngobrol.catat') {
    if (!ngAktif_()) return { ok: false, mati: true, error: 'Ngobrol sedang dimatikan' };
    var prep = ngPrepare_(req);
    if (!prep.text) return { ok: false, error: 'Pesannya kosong' };
    if (action === 'ngobrol.catat') {                        // the browser finished a Live turn: clean, keep, return
      var c2 = ngCleanReply(String(req.raw || ''), prep.mode, req.raw);
      ngKeep_(prep.mode, prep.text, c2, String(req.model || 'live'), req.ingat);
      return { ok: true, balasan: c2.balasan, jalur: 'live' };
    }
    var stop = ngGuard_(); if (stop) return { ok: false, sibuk: true, error: stop };
    var run = ngTrickle_('balas', ngEstTokens(prep.system + JSON.stringify(prep.contents)), function (m, id) {
      return ngGenerate_(m, id, prep.system, prep.contents, ngSchema());
    });
    if (run.live) {
      var tok = ngLiveToken_(run.id, prep.system);
      return tok ? { ok: true, jalur: 'live', token: tok, model: run.id, nama: run.live.nama } : { ok: false, sibuk: true };
    }
    if (!run.ok) return { ok: false, sibuk: true, error: 'Semua model sedang penuh' };
    var clean = ngCleanReply(run.res.text, prep.mode, run.res.text);
    if (!clean.balasan.length) return { ok: false, sibuk: true, error: 'Jawabannya kosong' };
    if (!req.uji) ngKeep_(prep.mode, prep.text, clean, run.model.nama, req.ingat);
    return { ok: true, jalur: 'rest', balasan: clean.balasan, model: run.model.nama };
  }
  if (action === 'ngobrol.rapikan') return ngTidy_(!!req.paksa);
  if (action === 'memori.daftar') {
    var idx = ngIndex_();
    return { ok: true, index: idx, harian: ngHarian_(40), izin: ngJSON_(ngRead_('', 'izin.json'), { ejakBolehLihat: false }) };
  }
  if (action === 'memori.baca') {
    var id = ngSlug(req.id); var row = ngIndex_().notes.filter(function (n) { return n.id === id; })[0];
    if (!row || row.forgotten) return { ok: false, error: 'Tidak ada' };
    return { ok: true, id: id, isi: ngNoteText_(id) };
  }
  if (action === 'memori.lupakan' || action === 'memori.sematkan') {
    var nid = ngSlug(req.id), nowIso = ngNowIso_();
    var res = action === 'memori.lupakan' ? ngForget(ngIndex_(), nid, nowIso) : ngPin(ngIndex_(), nid, req.on !== false, nowIso);
    if (!res.ok) return { ok: false, error: 'Tidak ada' };
    if (action === 'memori.lupakan') { var f = ngFile_('catatan', nid + '.md'); if (f) f.moveTo(ngDir_('catatan/arsip')); }
    ngSaveIndex_(res.index);
    return { ok: true };
  }
  if (action === 'memori.izin') {
    ngWrite_('', 'izin.json', JSON.stringify({ ejakBolehLihat: !!req.ejakBolehLihat, at: ngNowIso_() }));
    return { ok: true };
  }
  if (action === 'rumah.simpan') { ngWrite_('', 'rumah.json', JSON.stringify(req.rumah || {})); return { ok: true }; }
  if (action === 'rumah.muat') return { ok: true, rumah: ngJSON_(ngRead_('', 'rumah.json'), null) };
  return { ok: false, error: 'Aksi Ngobrol tidak dikenal: ' + action };
}

/** Pawon's read-only window. No session: a shared key (Script Property PAWON_BRIDGE_KEY ↔ Pawon Worker secret). */
function ngobrolJembatan_(req) {
  var k = ngProps_().getProperty('PAWON_BRIDGE_KEY');
  if (!k || !req.kunci || !safeEq_(String(req.kunci), k)) return { ok: false, error: 'Jembatan tertutup' };
  if (req.action !== 'jembatan.ringkas') return { ok: false, error: 'Aksi jembatan tidak dikenal' };
  var izin = ngJSON_(ngRead_('', 'izin.json'), { ejakBolehLihat: false });
  var u = ngUsage_(Date.now()), pakai = {};
  Object.keys(u.m).forEach(function (n) { pakai[n] = u.m[n].d; });
  return { ok: true, at: ngNowIso_(), memori: ngForPawon(ngIndex_(), izin), harian: ngHarian_(40), pemakaian: { hari: u.day, model: pakai }, engine: NG_ENGINE_VERSION };
}

/** Run once from the editor: makes the Pawon bridge key and prints it (copy it into Cloudflare as FROMODYSSEY_BRIDGE_KEY). */
function buatKunciJembatan() {
  var k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  ngProps_().setProperty('PAWON_BRIDGE_KEY', k);
  Logger.log('PAWON_BRIDGE_KEY = ' + k);
}

/** Run from the editor to check the key and the model list without the app. */
function cobaNgobrol() {
  var models = ngModels_(); ngProps_().deleteProperty('NG_IDS');
  var ids = ngIds_(models);
  models.forEach(function (m) { Logger.log(m.nama + ' → ' + (ids[m.nama] || '(tidak ada)')); });
  Logger.log(JSON.stringify(ngobrolRoute_('ngobrol', { mode: 'bersama', text: 'Halo kalian, ini tes dari Ejak.', turns: [], ingat: false, uji: true }, 'tes')));
}
