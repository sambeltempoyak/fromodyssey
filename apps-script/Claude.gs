/**
 * Claude.gs - Claude sebagai penjawab pertama Ngunguk & Cegu, dengan batas belanja bulanan. Sesudah itu Gemini gratis seperti biasa.
 * -----------------------------------------------------------------------------------------------------------------------------
 * Tempel sebagai berkas skrip keempat bernama "Claude" di proyek Apps Script yang sama (di samping Code, Ngobrol, Ingatan).
 * Script Properties:
 *   CLAUDE_API_KEY   kunci API dari Claude Console. JANGAN pernah ditulis di berkas mana pun. Tanpa kunci ini, semuanya Gemini seperti dulu.
 *   CLAUDE_BATAS     (boleh kosong) batas belanja per bulan dalam dolar; bawaan 50. Isi 0 untuk mematikan Claude.
 *   CLAUDE_MODEL     (boleh kosong) id model; bawaan claude-opus-5-6. Hanya yang ada di CL_HARGA.
 * Yang ditulis skrip ini sendiri: CL_PAKAI (hitungan bulan ini), CL_JEDA (istirahat sesudah galat).
 *
 * Cara kerjanya: Ngobrol.gs (salinan dari Pawon, tidak boleh diedit) memilih model lewat ngTrickle_ dan memanggilnya lewat ngGenerate_.
 * clPasang_() dipanggil Code.gs di awal tiap permintaan dan membungkus keduanya. Claude hanya untuk balasan ke Berta ('balas': Ngobrol
 * dan tanggapan esai); merapikan ingatan ('latar') tetap Gemini. Apa pun yang gagal di Claude jatuh ke Gemini pada pesan yang sama.
 *
 * Batasnya: sebelum memanggil, biaya TERMAHAL yang mungkin dipesan dulu; sesudah dijawab diganti biaya sebenarnya dari `usage`.
 * Kalau pesanannya tidak muat lagi, Claude tidak dipanggil. Bulannya bulan kalender UTC, sama dengan batas belanja di Claude Console.
 * Pasang juga batas yang sama di Console (workspace > spend limit): itu pagar kedua, kalau hitungan di sini meleset.
 *
 * Dari editor: jalankan cekClaude() untuk mencoba kuncinya dan melihat pemakaian bulan ini di log.
 */
var CL_URL = 'https://api.anthropic.com/v1/messages', CL_VERSI = '2026-10-21';
/** Dolar per satu juta token: masuk, tulis cache (5 menit), baca cache, keluar. Cek di platform.claude.com kalau menambah model. */
var CL_HARGA = {
  'claude-opus-5-6': { nama: 'Claude Opus 5.6', masuk: 4, tulis: 5, baca: 0.2, keluar: 20 },
  'claude-sonnet-5-6': { nama: 'Claude Sonnet 5.6', masuk: 2, tulis: 2.5, baca: 0.1, keluar: 10 },
  'claude-haiku-5-5': { nama: 'Claude Haiku 5.5', masuk: 0.1, tulis: 0.125, baca: 0.01, keluar: 0.5 },                // harga untuk pesan sampai 100 ribu token; pesan kita jauh di bawahnya
};
var CL_BATAS_BAWAAN = 50, CL_MAKS_TOKEN = 4096;
/** Model gratis Google yang lebih baru dari daftar di Ngobrol.gs. Batasnya dibaca di AI Studio (tingkat gratis) 29 Des 2026; batas model lain di Ngobrol.gs juga cocok semua. */
var CL_GEMINI_BARU = [{ nama: 'Gemini Helium', id: 'gemini-helium', jalur: 'rest', rpm: 5, tpm: 250000, rpd: 20 }];

/** Tab catatan pemakaian di sheet Ingatan: angka saja, tidak pernah isi pesannya (percakapannya ada di tab Obrolan, dengan nama modelnya). */
var CL_TAB = 'Pemakaian AI', CL_KOLOM = ['Waktu', 'Tempat', 'Penjawab', 'Token masuk', 'Dari cache', 'Token keluar', 'Biaya (USD)', 'Terpakai bulan ini (USD)', 'Lama (detik)', 'Keterangan'];
/** Masa uji: kunci API-nya kunci percobaan yang berakhir di tanggal ini. Hanya untuk ringkasan di aplikasi; yang mematikan Claude adalah kuncinya sendiri (galat 401, lalu Gemini). */
var CL_UJI = { dari: '2026-12-29', sampai: '2027-01-28' };

var CL_ASLI_ = null, CL_KINI_ = clKosong_();
function clKosong_(mesin) { return { mesin: mesin || '', alasan: '', nama: '', masuk: 0, cache: 0, keluar: 0, total: 0, usd: 0, lama: 0 }; }

/* ---------- hitungan bulan ini ---------- */
function clProps_() { return PropertiesService.getScriptProperties(); }
/** Model yang dipilih di aplikasi; kalau tidak ada (Otomatis), CLAUDE_MODEL, lalu Opus. */
function clModel_() { if (CL_KINI_.mesin === 'claude' && CL_HARGA[CL_KINI_.model]) return CL_KINI_.model; var m = String(clProps_().getProperty('CLAUDE_MODEL') || '').trim(); return CL_HARGA[m] ? m : 'claude-opus-5-6'; }
function clBatas_() {
  var s = clProps_().getProperty('CLAUDE_BATAS'); if (s == null || String(s).trim() === '') return CL_BATAS_BAWAAN;
  var n = Number(String(s).replace(/[$\s]/g, '').replace(',', '.')); return n >= 0 ? n : 0;                       // tidak terbaca: jangan belanja
}
function clBulan_() { return new Date().toISOString().slice(0, 7); }
function clPakai_() { var u = ngJSON_(clProps_().getProperty('CL_PAKAI'), null); return u && u.bulan === clBulan_() ? u : { bulan: clBulan_(), usd: 0, n: 0 }; }
function clTambah_(bulan, usd, n) {
  var u = clPakai_(); if (u.bulan !== bulan) return;                                                              // bulannya sudah berganti
  u.usd = Math.max(0, Math.round((u.usd + usd) * 1e6) / 1e6); u.n += n || 0; clProps_().setProperty('CL_PAKAI', JSON.stringify(u));
}
function clJeda_() { return ngJSON_(clProps_().getProperty('CL_JEDA'), null) || { sampai: 0 }; }
/** '' = boleh dipakai; selain itu alasannya: 'mati' (tanpa kunci / batas 0), 'habis', 'jeda'. */
function clHalangan_(perlu) {
  var b = clBatas_(); if (!clProps_().getProperty('CLAUDE_API_KEY') || !b) return 'mati';
  if (clPakai_().usd + (perlu || 0) > b) return 'habis';
  return clJeda_().sampai > Date.now() ? 'jeda' : '';
}
function clBiaya_(h, u) {
  return ((u.input_tokens || 0) * h.masuk + (u.cache_creation_input_tokens || 0) * h.tulis + (u.cache_read_input_tokens || 0) * h.baca + (u.output_tokens || 0) * h.keluar) / 1e6;
}

/* ---------- satu panggilan ---------- */
/** Skema gaya Gemini (ngSchema) ke JSON Schema: huruf kecil, semua kolom wajib, tanpa kolom lain. */
function clSkema_(s) {
  var o = { type: String(s.type).toLowerCase() }; if (s.enum) o.enum = s.enum; if (s.items) o.items = clSkema_(s.items);
  if (s.properties) { o.properties = {}; Object.keys(s.properties).forEach(function (k) { o.properties[k] = clSkema_(s.properties[k]); }); o.required = Object.keys(s.properties); o.additionalProperties = false; }
  return o;
}
function clIsi_(model, system, contents, schema) {
  var i = system.indexOf('\n\n## Sekarang\n'), blok = [];                                                         // jiwa mereka tetap; jam, ingatan, dan tugasnya berubah
  if (i > 0) blok.push({ type: 'text', text: system.slice(0, i), cache_control: { type: 'ephemeral' } });
  blok.push({ type: 'text', text: i > 0 ? system.slice(i + 2) : system });
  return { model: model, max_tokens: CL_MAKS_TOKEN, system: blok, output_config: { effort: 'low', format: { type: 'json_schema', schema: clSkema_(schema) } },
    messages: contents.map(function (c) { return { role: c.role === 'model' ? 'assistant' : 'user', content: c.parts.map(function (p) { return p.text; }).join('\n') }; }) };
}
function clIstirahat_(menit, status, badan) {
  var e = (ngJSON_(badan, {}) || {}).error || {};
  clProps_().setProperty('CL_JEDA', JSON.stringify({ sampai: Date.now() + menit * 60000, status: status, jenis: String(e.type || '').slice(0, 60), pesan: String(e.message || badan || '').slice(0, 300) }));
}
/** Bentuk jawabannya sama dengan ngGenerate_: {ok, status, text, tokens, body}. */
function clMinta_(system, contents, schema) {
  var model = clModel_(), h = CL_HARGA[model], payload = JSON.stringify(clIsi_(model, system, contents, schema)), bulan = clBulan_();
  var pesan = (Utilities.newBlob(payload).getBytes().length / 2 * h.tulis + CL_MAKS_TOKEN * h.keluar) / 1e6;      // dua bita per token: sengaja kemahalan
  var halang = ngLocked_(function () { var x = clHalangan_(pesan); if (!x) clTambah_(bulan, pesan, 0); return x; });
  if (halang) return { ok: false, status: 0, halang: halang };
  var r, kode, badan;
  try {
    r = UrlFetchApp.fetch(CL_URL, { method: 'post', contentType: 'application/json', payload: payload, muteHttpExceptions: true,
      headers: { 'x-api-key': clProps_().getProperty('CLAUDE_API_KEY').trim(), 'anthropic-version': CL_VERSI } });
    kode = r.getResponseCode(); badan = r.getContentText();
  } catch (e) {                                                                                                  // putus di tengah: mungkin tetap ditagih, jadi pesanannya dibiarkan
    clIstirahat_(2, 0, String(e && e.message || e)); return { ok: false, status: 0, halang: 'gagal' };
  }
  if (kode !== 200) {                                                                                            // galat tidak ditagih
    ngLocked_(function () { clTambah_(bulan, -pesan, 0); });
    clIstirahat_(kode >= 500 || kode === 429 ? 2 : kode === 401 ? 360 : 30, kode, badan);                                             // 4xx: kunci, kredit, atau batas Console; jangan diketuk di setiap pesan
    return { ok: false, status: kode, body: badan, halang: 'gagal' };
  }
  var j = ngJSON_(badan, null);
  if (!j || !j.usage) return { ok: false, status: kode, body: badan, halang: 'gagal' };                          // tidak tahu biayanya: pesanannya dibiarkan
  var u = j.usage, biaya = clBiaya_(h, u);
  ngLocked_(function () { clTambah_(bulan, biaya - pesan, 1); });
  CL_KINI_.usd += biaya; CL_KINI_.cache = u.cache_read_input_tokens || 0; CL_KINI_.keluar = u.output_tokens || 0;
  CL_KINI_.masuk = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + CL_KINI_.cache; CL_KINI_.total = CL_KINI_.masuk + CL_KINI_.keluar;
  var teks = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).pop() || '', o = ngJSON_(teks, null);
  var baik = j.stop_reason === 'end_turn' && o && Array.isArray(o.balasan) && o.balasan.some(function (b) { return b && String(b.teks || '').trim(); });
  return { ok: !!baik, status: kode, text: teks, tokens: (j.usage.input_tokens || 0) + (j.usage.output_tokens || 0), body: baik ? '' : String(j.stop_reason), halang: baik ? '' : 'gagal' };
}

/* ---------- pemasangan (dari Code.gs, tiap permintaan) ---------- */
function clPasang_(req) {
  CL_KINI_ = clKosong_(String(req && req.mesin || '')); CL_KINI_.rinci = !!(req && req.rinci); CL_KINI_.model = String(req && req.model || '');
  if (typeof IG_TAB === 'object') IG_TAB[CL_TAB] = CL_KOLOM;
  if (CL_ASLI_ || typeof ngTrickle_ !== 'function' || typeof ngGenerate_ !== 'function' || typeof ngModels_ !== 'function') return;
  CL_ASLI_ = { trickle: ngTrickle_, generate: ngGenerate_, models: ngModels_ };
  ngModels_ = function () {
    var m = daftar(), x = CL_KINI_.dulu && m.filter(function (o) { return o.nama === CL_KINI_.model; })[0]; return x ? [x].concat(m.filter(function (o) { return o !== x; })) : m;      // model Gemini yang dipilih di aplikasi dicoba dulu
  };
  var daftar = function () {
    var m = CL_ASLI_.models(); if (m !== NG_MODELS_DEFAULT) return m;                                             // AI_MODELS diisi sendiri: hormati
    return CL_GEMINI_BARU.filter(function (b) { return !m.some(function (x) { return x.id === b.id; }); }).concat(m);
  };
  ngGenerate_ = function (model, id, system, contents, schema) {
    return model && model.claude ? clMinta_(system, contents, schema) : CL_ASLI_.generate(model, id, system, contents, schema);
  };
  ngTrickle_ = function (kind, estTok, call) {
    if (kind === 'balas' && CL_KINI_.mesin !== 'gemini') {
      var res, mulai = Date.now(); try { res = call({ nama: CL_HARGA[clModel_()].nama, claude: true }, clModel_()); } catch (e) { console.warn('Claude: ' + e); res = { ok: false, halang: 'gagal' }; }
      if (res.ok) { CL_KINI_.nama = CL_HARGA[clModel_()].nama; CL_KINI_.lama = Date.now() - mulai; }
      if (res.ok) return { ok: true, res: res, model: { nama: CL_HARGA[clModel_()].nama } };
      CL_KINI_.alasan = res.halang || 'gagal';
    }
    CL_KINI_.dulu = kind === 'balas' && CL_KINI_.mesin === 'gemini';
    var m0 = Date.now(), g; try { g = CL_ASLI_.trickle(kind, estTok, call); } finally { CL_KINI_.dulu = false; }
    if (kind === 'balas' && g.ok) { CL_KINI_.lama = Date.now() - m0; CL_KINI_.nama = g.model.nama; CL_KINI_.masuk = CL_KINI_.cache = CL_KINI_.keluar = 0; CL_KINI_.total = g.res.tokens || 0; }      // Gemini hanya memberi jumlahnya
    return g;
  };
}
/** Persen jatah bulan ini yang sudah terpakai (satu desimal), atau null kalau Claude tidak dipakai. */
function clBagian_() { var b = clBatas_(); return clHalangan_(0) === 'mati' ? null : Math.min(100, Math.round(clPakai_().usd / b * 1000) / 10); }
/** Semua batas untuk layar Pemakaian di aplikasi (js/pakai.js). Waktu pulih dalam milidetik; Gemini dihitung per hari Pasifik, seperti Google. */
function clMeter_() {
  var kini = Date.now(), d = new Date(kini), u = ngUsage_(kini), ids = ngIds_(ngModels_()), p = clPakai_(), x = clHalangan_(0), g = ngJSON_(clProps_().getProperty('NG_GUARD'), {}), hari = ngToday_();
  var hms = Utilities.formatDate(d, NG_TZ, 'HH:mm:ss').split(':').map(Number), pasifik = ngNextPacificMidnight_(kini) - 5000;
  var m = { claude: x === 'mati' ? null : { usd: p.usd, batas: clBatas_(), n: p.n, habis: x === 'habis', sampai: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) },
    gemini: ngModels_().filter(function (o) { return o.jalur === 'rest' && o.rpd && ids[o.nama]; }).map(function (o) {
      var s = u.m[o.nama] || {}; return { nama: o.nama, n: s.d || 0, batas: o.rpd, cadangan: !!o.gemma, habis: (s.d || 0) >= o.rpd };
    }), geminiSampai: Math.round(pasifik / 60000) * 60000,
    pesan: { n: g && g.day === hari ? g.n || 0 : 0, batas: NG_DAY_CAP, sampai: Math.round((kini + (86400 - hms[0] * 3600 - hms[1] * 60 - hms[2]) * 1000) / 60000) * 60000 } };
  if (CL_KINI_.rinci && typeof igTab_ === 'function') { m.akhir = igAman_(clAkhir_, []); m.uji = igAman_(clUji_, null); }
  return m;
}
/** Ringkasan masa uji dari tab Pemakaian AI: biaya, lama menjawab (nilai tengah), dan kegagalan, Claude di samping Gemini. */
function clUji_() {
  var c = { n: 0, usd: 0, gagal: 0, lama: [], keluar: 0 }, g = { n: 0, lama: [] }, hari = {}, per = {};
  var milik = function (nama) { return per[nama] || (per[nama] = { nama: nama, n: 0, usd: 0, gagal: 0, lama: [] }); };
  igBaca_(igTab_(CL_TAB)).forEach(function (o) {
    var h = String(o['Waktu']).slice(0, 10); if (h < CL_UJI.dari || h > CL_UJI.sampai) return; hari[h] = 1;
    var ini = /^Claude/.test(o['Penjawab']) ? c : g, d = Number(o['Lama (detik)']) || 0; ini.n++; if (d) ini.lama.push(d);
    c.usd += Number(o['Biaya (USD)']) || 0; c.keluar += Number(o['Token keluar']) || 0; if (/Claude gagal/.test(o['Keterangan'])) c.gagal++;      // yang gagal bisa tetap ditagih
    var f = /Claude gagal(?: \(([^)]+)\))?/.exec(o['Keterangan']); if (ini !== c && !f) return; var p = milik(ini === c ? o['Penjawab'] : f[1] || 'Claude Opus 5.6');
    p.usd += Number(o['Biaya (USD)']) || 0; if (f) p.gagal++; else { p.n++; if (d) p.lama.push(d); }
  });
  var tengah = function (a) { a.sort(function (x, y) { return x - y; }); var i = a.length >> 1; return !a.length ? 0 : Math.round((a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2) * 10) / 10; };
  return { dari: CL_UJI.dari, sampai: CL_UJI.sampai, hari: Object.keys(hari).length, claude: { n: c.n, usd: Math.round(c.usd * 1e4) / 1e4, gagal: c.gagal, detik: tengah(c.lama), keluar: c.n ? Math.round(c.keluar / c.n) : 0 }, gemini: { n: g.n, detik: tengah(g.lama) },
    model: Object.keys(per).sort().map(function (k) { var p = per[k]; return { nama: k, n: p.n, usd: Math.round(p.usd * 1e4) / 1e4, gagal: p.gagal, detik: tengah(p.lama) }; }) };
}
/** Delapan jawaban terakhir dari tab Pemakaian AI, terbaru lebih dulu. */
function clAkhir_() {
  var sh = igTab_(CL_TAB), n = sh.getLastRow(); if (n < 2) return [];
  var kol = igKolom_(sh), dari = Math.max(2, n - 7), angka = function (s) { return Number(s) || 0; };
  return sh.getRange(dari, 1, n - dari + 1, kol.length).getDisplayValues().map(function (r) {
    var o = {}; kol.forEach(function (k, i) { o[k] = igLepas_(r[i]); });
    return { at: new Date(o['Waktu'].replace(' ', 'T') + ':00+07:00').getTime(), tempat: o['Tempat'], nama: o['Penjawab'], masuk: angka(o['Token masuk']), keluar: angka(o['Token keluar']), total: angka(String(o['Keterangan']).split(' ')[0]), usd: angka(o['Biaya (USD)']) };
  }).reverse();
}
function clCatat_(tempat) {
  if (typeof igTambah_ !== 'function') return; var k = CL_KINI_, claude = !!k.masuk;
  igAman_(function () {
    var sh = igTab_(CL_TAB), kol = igKolom_(sh); CL_KOLOM.forEach(function (n) { if (kol.indexOf(n) < 0) { sh.getRange(1, kol.length + 1).setValue(n); kol.push(n); } });      // tab dari versi sebelumnya: tambahkan kolom barunya
    igTambah_(CL_TAB, [{ 'Waktu': igWaktu_(), 'Tempat': tempat, 'Penjawab': k.nama, 'Token masuk': claude ? k.masuk : '', 'Dari cache': claude ? k.cache : '', 'Token keluar': claude ? k.keluar : '',
      'Biaya (USD)': k.usd.toFixed(4), 'Terpakai bulan ini (USD)': clPakai_().usd.toFixed(2), 'Lama (detik)': (k.lama / 1000).toFixed(1),
      'Keterangan': (claude ? '' : k.total + ' token seluruhnya. ') + ({ habis: 'Jatah Claude habis.', gagal: 'Claude gagal (' + CL_HARGA[clModel_()].nama + ').', jeda: 'Claude sedang istirahat sesudah galat.' }[k.alasan] || '') }]);
  });
}
/** Tambahan untuk jawaban ke aplikasi: siapa yang menjawab dan berapa tokennya, kenapa bukan Claude, dan (untuk ngobrol.versi) apakah Claude tersedia. */
function clTempel_(action, r) {
  if (r && typeof r === 'object') {
    if (action === 'ngobrol.versi') { var x = clHalangan_(0); r.claude = { ada: x !== 'mati', habis: x === 'habis', bagian: clBagian_(), model: Object.keys(CL_HARGA).map(function (id) { return { id: id, nama: CL_HARGA[id].nama }; }) }; if (typeof ngModels_ === 'function') r.meter = clMeter_(); }
    else if (CL_KINI_.alasan && CL_KINI_.alasan !== 'mati') r.bukanClaude = CL_KINI_.alasan;
    if (r.ok && r.balasan && CL_KINI_.nama && (action === 'ngobrol' || action === 'belajar.tanggap')) {
      r.pakai = { nama: CL_KINI_.nama, masuk: CL_KINI_.masuk, keluar: CL_KINI_.keluar, total: CL_KINI_.total, bagian: clBagian_() };
      clCatat_(action === 'ngobrol' ? 'Ngobrol' : 'Belajar');
    }
  }
  return r;
}

/* ---------- dari editor ---------- */
/** Coba kuncinya dengan satu pesan pendek (biayanya sekitar satu dua sen) dan tulis pemakaian bulan ini di log. */
function cekClaude() {
  if (!clProps_().getProperty('CLAUDE_API_KEY')) { Logger.log('CLAUDE_API_KEY belum diisi di Script Properties.'); return; }
  clProps_().deleteProperty('CL_JEDA'); clPasang_({});
  var r = clMinta_(ngSystem(ngSoul_(), 'bersama', [], {}, null, 10, ngCall_()), [{ role: 'user', parts: [{ text: 'Halo kalian, ini tes dari Ejak.' }] }], ngSchema());
  var u = clPakai_(), j = clJeda_();
  Logger.log(r.ok ? 'Claude menjawab: ' + r.text : 'Claude belum menjawab (' + r.halang + (r.status ? ', ' + r.status : '') + '). ' + (j.pesan || r.body || ''));
  Logger.log('Bulan ' + u.bulan + ' (UTC): $' + u.usd.toFixed(3) + ' dari $' + clBatas_() + ', ' + u.n + ' jawaban, model ' + clModel_() + '.');
}
