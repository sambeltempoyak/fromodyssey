/**
 * Ingatan.gs - satu ingatan Ngunguk & Cegu dalam Google Sheets (fromodyssey, v6)
 * -----------------------------------------------------------------------------
 * File skrip KETIGA di proyek Apps Script yang sama dengan Code.gs dan Ngobrol.gs. Tidak berisi rahasia, bisa ditempel utuh.
 *
 *   99 Sistem/ngunguk-cegu/Ingatan Ngunguk & Cegu            satu berkas, satu tab per jenis ingatan (IG_TAB di bawah)
 *   99 Sistem/ngunguk-cegu/rahasia/Rahasia Berta             berkas TERPISAH untuk obrolan "jangan diingat"
 *
 * Dua arah: tab Dialog, Fakta, dan Aturan balasan DIBACA aplikasi (ubah di sheet, berlaku dalam ±10 menit).
 * Satu arah: tab lain hanya ditulis aplikasi; mengubahnya di sheet tidak mengubah progres Berta.
 * Rahasia tidak pernah masuk ke bahan jawaban. Hanya baris yang "Boleh diingat"-nya diisi "ya" oleh Berta yang masuk antrean ingatan.
 *
 * MANIFEST: tambahkan "https://www.googleapis.com/auth/spreadsheets" ke oauthScopes, lalu jalankan pasangIngatan() sekali.
 * Kalau file ini atau izinnya belum ada, semua yang lama tetap jalan seperti biasa.
 * Memakai: ROOT_ID, SYS_NAME, folderAt_ (Code.gs); ng* (Ngobrol.gs, tidak diedit).
 */
var IG_NAMA = 'Ingatan Ngunguk & Cegu', IG_NAMA_RAHASIA = 'Rahasia Berta';
var IG_TZ = 'Asia/Jakarta', IG_SEGAR = 600, IG_SEL_MAX = 45000;
var IG_TAB = {
  'Dialog Ngunguk': ['Kapan', 'Kalimat', 'Aktif', 'Asal', 'Catatan'],
  'Dialog Cegu': ['Kapan', 'Kalimat', 'Aktif', 'Asal', 'Catatan'],
  'Fakta': ['Kalimat', 'Aktif', 'Asal', 'Catatan'],
  'Aturan balasan': ['Bagian', 'Topik', 'Aturan', 'Aktif', 'Catatan'],
  'Esai Berta': ['Kunci', 'Tanggal', 'Unit', 'Pelajaran', 'Pertanyaan', 'Jawaban', 'Versi', 'Dicatat'],
  'Obrolan': ['Waktu', 'Tempat', 'Dengan', 'Siapa', 'Teks', 'Model', 'ID'],
  'Kenangan': ['ID', 'Judul', 'Milik', 'Jenis', 'Ringkas', 'Isi', 'Disematkan', 'Diperbarui'],
  'Pelajaran': ['ID', 'Unit', 'Pelajaran', 'Selesai', 'Nilai terbaik', 'Tanggal'],
  'Cadangan harian': ['Tanggal', 'Pelajaran selesai', 'XP', 'Jawaban esai', 'Soal diulang', 'Berkas cadangan', 'Terakhir disimpan']
};
var IG_TAB_RAHASIA = { 'Rahasia': ['ID', 'Waktu', 'Dengan', 'Siapa', 'Teks', 'Boleh diingat', 'Sudah diingat'] };

/* ---------- alat kecil ---------- */
function igProps_() { return PropertiesService.getScriptProperties(); }
function igWaktu_(d, pola) { return Utilities.formatDate(d || new Date(), IG_TZ, pola || 'yyyy-MM-dd HH:mm'); }
function igKunci_(fn) { var l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }
function igAman_(fn, cadangan) { try { return fn(); } catch (e) { console.warn('Ingatan: ' + e); return cadangan; } }
/** Teks apa adanya: tidak pernah jadi rumus, tidak melebihi batas sel. */
function igSel_(v) {
  var s = String(v == null ? '' : v); if (s.length > IG_SEL_MAX) s = s.slice(0, IG_SEL_MAX) + '… (terpotong)';
  return /^[=+\-@']/.test(s) ? "'" + s : s;
}
/** Kebalikan igSel_: tanda kutip pelindung tidak ikut terbaca kalau Sheets menyimpannya. */
function igLepas_(s) { return String(s == null ? '' : s).replace(/^'(?=[=+\-@'])/, ''); }
function igAktif_(v) { v = String(v || '').trim().toLowerCase(); return v === '' || v === 'ya'; }

/* ---------- berkas dan tab ---------- */
function igFolder_(rahasia) { return folderAt_([SYS_NAME, 'ngunguk-cegu'].concat(rahasia ? ['rahasia'] : []), true); }
function igBuka_(rahasia) {
  var p = igProps_(), prop = rahasia ? 'IG_RAHASIA_ID' : 'IG_ID', nama = rahasia ? IG_NAMA_RAHASIA : IG_NAMA, id = p.getProperty(prop);
  if (id) { try { if (!DriveApp.getFileById(id).isTrashed()) return SpreadsheetApp.openById(id); } catch (e) { /* dicari ulang */ } }
  return igKunci_(function () {
    var folder = igFolder_(rahasia), it = folder.getFilesByName(nama), ss = null;
    while (it.hasNext() && !ss) { var f = it.next(); if (f.getMimeType() === 'application/vnd.google-apps.spreadsheet') ss = SpreadsheetApp.openById(f.getId()); }
    if (!ss) { ss = SpreadsheetApp.create(nama); DriveApp.getFileById(ss.getId()).moveTo(folder); }
    p.setProperty(prop, ss.getId());
    return ss;
  });
}
function igTab_(nama) {
  var rahasia = !!IG_TAB_RAHASIA[nama], kolom = IG_TAB[nama] || IG_TAB_RAHASIA[nama], ss = igBuka_(rahasia), sh = ss.getSheetByName(nama);
  if (!sh) {
    sh = ss.insertSheet(nama);
    sh.getRange(1, 1, sh.getMaxRows(), kolom.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
/** Kolom dikenali dari judulnya, jadi boleh digeser atau ditambah kolom lain di sheet. */
function igKolom_(sh) { return sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0].map(function (s) { return s.trim(); }); }
function igBaca_(sh) {
  var n = sh.getLastRow(); if (n < 2) return [];
  var kol = igKolom_(sh);
  return sh.getRange(2, 1, n - 1, kol.length).getDisplayValues().map(function (r, i) {
    var o = { _r: i + 2 }; kol.forEach(function (k, j) { if (k) o[k] = igLepas_(r[j]); }); return o;
  });
}
function igTulisBaris_(sh, mulai, baris) {
  if (!baris.length) return;
  var kol = igKolom_(sh), kurang = mulai + baris.length - 1 - sh.getMaxRows();
  if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang);
  sh.getRange(mulai, 1, baris.length, kol.length).setNumberFormat('@').setValues(baris.map(function (o) { return kol.map(function (k) { return igSel_(o[k]); }); }));
}
function igTambah_(nama, baris) { if (!baris.length) return; var sh = igTab_(nama); igKunci_(function () { igTulisBaris_(sh, sh.getLastRow() + 1, baris); }); }
function igUbah_(sh, r, kolom, nilai) { var i = igKolom_(sh).indexOf(kolom); if (i >= 0) sh.getRange(r, i + 1).setValue(igSel_(nilai)); }

/* ---------- aturan balasan: sheet -> jiwa yang dibaca Ngobrol.gs ----------
 * Ngobrol.gs membaca jiwanya dari cache 'ng.soul' lebih dulu, jadi cukup mengisi cache itu; filenya tidak perlu diubah. */
var IG_BAGIAN = ['readme', 'persona.ngunguk', 'persona.cegu', 'bersama', 'memori'];
function igGabungJiwa_(dasar, baris) {
  var j = JSON.parse(JSON.stringify(dasar));
  IG_BAGIAN.forEach(function (b) {
    var isi = baris.filter(function (r) { return r.Bagian === b && igAktif_(r.Aktif) && String(r.Aturan || '').trim(); }).map(function (r) { return String(r.Aturan).trim(); });
    if (!isi.length) return;                                  // bagian kosong: pakai jiwa bawaan
    var teks = isi.map(function (s) { return /^#/.test(s) ? '\n' + s : s; }).join('\n').trim() + '\n';
    if (b === 'readme') {                                     // batas aman tidak bisa hilang karena baris terhapus
      var i = dasar.readme.indexOf('## Hard lines');
      if (i >= 0 && teks.indexOf('## Hard lines') < 0) teks += '\n' + dasar.readme.slice(i);
      j.readme = teks;
    } else if (b.indexOf('persona.') === 0) j.persona[b.slice(8)] = teks;
    else j[b] = teks;
  });
  return j;
}
function igJiwa_() {
  var c = CacheService.getScriptCache(); if (c.get('ig.segar')) return;
  igAman_(function () {
    var dasar = c.get('ig.dasar');
    if (!dasar) { c.remove('ng.soul'); dasar = JSON.stringify(ngSoul_()); c.put('ig.dasar', dasar, 21600); }
    c.put('ng.soul', JSON.stringify(igGabungJiwa_(JSON.parse(dasar), igBaca_(igTab_('Aturan balasan')))), 21600);
  });
  c.put('ig.segar', '1', IG_SEGAR);                           // gagal pun jangan dicoba di setiap pesan
}

/* ---------- dialog pojok untuk aplikasi ---------- */
function igDialog_() {
  var c = CacheService.getScriptCache(), ada = c.get('ig.dialog'); if (ada) return JSON.parse(ada);
  var out = { ngunguk: {}, cegu: {}, fakta: [] };
  [['Dialog Ngunguk', 'ngunguk'], ['Dialog Cegu', 'cegu']].forEach(function (t) {
    igBaca_(igTab_(t[0])).forEach(function (r) {
      var k = String(r.Kapan || '').trim(), s = String(r.Kalimat || '').trim();
      if (k && s && igAktif_(r.Aktif)) (out[t[1]][k] = out[t[1]][k] || []).push(s);
    });
  });
  igBaca_(igTab_('Fakta')).forEach(function (r) { var s = String(r.Kalimat || '').trim(); if (s && igAktif_(r.Aktif)) out.fakta.push(s); });
  try { c.put('ig.dialog', JSON.stringify(out), IG_SEGAR); } catch (e) { /* lebih dari 100 KB: tanpa cache */ }
  return out;
}

/* ---------- obrolan ---------- */
function igNama_(s) { return s === 'berta' ? 'Berta' : s === 'cegu' ? 'Cegu' : s === 'ngunguk' ? 'Ngunguk' : 'Berdua'; }
function igBarisObrolan_(at, tempat, mode, teks, balasan, model) {
  var id = 'o' + at.getTime(), w = igWaktu_(at);
  return [{ Waktu: w, Tempat: tempat, Dengan: igNama_(mode), Siapa: 'Berta', Teks: teks, Model: '', ID: id }]
    .concat((balasan || []).map(function (b) { return { Waktu: w, Tempat: tempat, Dengan: igNama_(mode), Siapa: igNama_(b.siapa), Teks: b.teks, Model: model || '', ID: id }; }));
}
function igCatat_(tempat, mode, teks, balasan, model) {
  igAman_(function () {
    igTambah_('Obrolan', igBarisObrolan_(new Date(), tempat, mode, teks, balasan, model));
    if (!igProps_().getProperty('IG_MULAI')) igProps_().setProperty('IG_MULAI', new Date().toISOString());
  });
}
function igNgobrol_(action, req, who) {
  igJiwa_();
  if (req.ingat !== false || req.uji) {
    var r = ngobrolRoute_(action, req, who);
    if (r && r.ok && r.balasan && !req.uji) igCatat_('Ngobrol', req.mode, String(req.text || '').trim(), r.balasan, r.model || req.model);
    return r;
  }
  // rahasia: dijawab seperti biasa, tetapi tidak masuk arsip obrolan maupun antrean ingatan
  var q = {}; for (var k in req) q[k] = req[k]; q.uji = true;
  var s;
  if (action === 'ngobrol.catat') {
    if (!ngAktif_()) return { ok: false, mati: true, error: 'Ngobrol sedang dimatikan' };
    var mode = ['ngunguk', 'cegu'].indexOf(req.mode) >= 0 ? req.mode : 'bersama';
    s = { ok: true, jalur: 'live', balasan: ngCleanReply(String(req.raw || ''), mode, req.raw).balasan };
  } else s = ngobrolRoute_(action, q, who);
  if (s && s.ok && s.balasan) igSimpanRahasia_(new Date(), req.mode, String(req.text || '').trim(), s.balasan);
  return s;
}

/* ---------- rahasia ---------- */
function igBarisRahasia_(at, mode, teks, balasan) {
  var id = 'r' + at.getTime(), w = igWaktu_(at);
  return [{ ID: id, Waktu: w, Dengan: igNama_(mode), Siapa: 'Berta', Teks: teks }].concat((balasan || []).map(function (b) { return { ID: id, Waktu: w, Dengan: igNama_(mode), Siapa: igNama_(b.siapa), Teks: b.teks }; }));
}
function igSimpanRahasia_(at, mode, teks, balasan) {
  try { igTambah_('Rahasia', igBarisRahasia_(at, mode, teks, balasan)); }
  catch (e) {                                                 // izin Sheets belum ada: tetap terpisah, tidak hilang
    console.warn('Ingatan rahasia: ' + e);
    igAman_(function () { ngAppend_('rahasia', 'tertunda.jsonl', JSON.stringify({ at: at.toISOString(), mode: mode, berta: teks, balasan: balasan })); });
  }
}
function igDaftarRahasia_() {
  var per = {}, urut = [];
  igBaca_(igTab_('Rahasia')).forEach(function (r) {
    if (!r.ID) return;
    if (!per[r.ID]) { per[r.ID] = { id: r.ID, waktu: r.Waktu, dengan: r.Dengan, baris: [], boleh: false, sudah: false }; urut.push(per[r.ID]); }
    var o = per[r.ID]; o.baris.push({ siapa: r.Siapa, teks: r.Teks });
    if (/^ya$/i.test(String(r['Boleh diingat'] || '').trim())) o.boleh = true;
    if (String(r['Sudah diingat'] || '').trim()) o.sudah = true;
  });
  return { ok: true, daftar: urut.reverse().slice(0, 100) };
}
function igIzinRahasia_(req) {
  var id = String(req.id || ''), sh = igTab_('Rahasia'), kena = igBaca_(sh).filter(function (r) { return r.ID === id && r.Siapa === 'Berta'; })[0];
  if (!kena) return { ok: false, error: 'Tidak ada' };
  igUbah_(sh, kena._r, 'Boleh diingat', req.on === false ? 'tidak' : 'ya');
  return { ok: true, masuk: igSerapRahasia_() };
}
/** Baris yang diizinkan Berta (lewat aplikasi atau langsung di sheet) masuk antrean; Ngobrol.gs merapikannya jadi kenangan. */
function igSerapRahasia_() {
  if (!igProps_().getProperty('IG_RAHASIA_ID')) return 0;
  var sh = igTab_('Rahasia'), jumlah = 0;
  igKunci_(function () {
    var siap = igBaca_(sh).filter(function (r) { return /^ya$/i.test(String(r['Boleh diingat'] || '').trim()) && !String(r['Sudah diingat'] || '').trim() && r.Siapa === 'Berta' && r.Teks; });
    if (!siap.length) return;
    var q = ngJSON_(ngRead_('', 'antrian.json'), []);
    siap.forEach(function (r) { q.push({ at: new Date().toISOString(), jenis: 'tentang-berta', who: r.Dengan === 'Cegu' ? 'cegu' : r.Dengan === 'Ngunguk' ? 'ngunguk' : 'bersama', isi: String(r.Teks).slice(0, 400) }); });
    ngWrite_('', 'antrian.json', JSON.stringify(q.slice(-80), null, 1));
    siap.forEach(function (r) { igUbah_(sh, r._r, 'Sudah diingat', igWaktu_()); });
    jumlah = siap.length;
  });
  return jumlah;
}

/* ---------- merapikan antrean jadi kenangan ----------
 * Pengganti ngTidy_ (Ngobrol.gs), yang mengosongkan antrean walau catatannya ditolak. Di sini: pilihan kolom dikunci lewat enum,
 * kolom yang kacau dibetulkan, antrean diproses sedikit demi sedikit, dan yang gagal dicoba lagi sebelum disisihkan utuh. */
var IG_ISI_SEKALI = 4, IG_COBA_MAX = 3, IG_JENIS = ['tentang-berta', 'kita', 'diri', 'cerita'], IG_SIAPA = ['ngunguk', 'cegu', 'bersama'];
function igBetulkan_(patches) {
  return (Array.isArray(patches) ? patches : []).map(function (p) {
    if (!p || typeof p !== 'object') return p;
    var o = {}; for (var k in p) o[k] = p[k];
    if (IG_SIAPA.indexOf(o.who) < 0) { var w = /^\s*(ngunguk|cegu|bersama)/i.exec(String(o.who || '')); o.who = w ? w[1].toLowerCase() : o.op === 'tulis' ? 'bersama' : o.who; }
    if (o.op === 'tulis') {
      if (IG_JENIS.indexOf(o.jenis) < 0) {
        var asal = (String(o.jenis || '') + ' ' + String(o.id || '')).toLowerCase();
        o.jenis = IG_JENIS.filter(function (j) { return asal.indexOf(j) >= 0; })[0] || 'tentang-berta';
      }
      if (!String(o.isi || '').trim()) o.isi = o.gist;
      if (!String(o.title || '').trim()) o.title = String(o.gist || o.isi || '').slice(0, 60);
      if (!o.id) o.id = o.title;
      o.isi = String(o.isi || '').slice(0, 1200);
    }
    return o;
  });
}
/** Satu daftar per jenis perubahan dengan semua kolom wajib: model kecil melewatkan kolom yang boleh kosong. */
function igSkemaRapi_() {
  var s = { type: 'STRING' }, daftar = function (kolom) { return { type: 'ARRAY', items: { type: 'OBJECT', properties: kolom, required: Object.keys(kolom), propertyOrdering: Object.keys(kolom) } }; };
  var duo = { type: 'STRING', enum: ['ngunguk', 'cegu'] };
  return { type: 'OBJECT', required: ['catatan'], propertyOrdering: ['catatan', 'harian', 'ikatan', 'arsip'], properties: {
    catatan: daftar({ isi: s, title: s, gist: s, id: s, jenis: { type: 'STRING', enum: IG_JENIS }, who: { type: 'STRING', enum: IG_SIAPA } }),
    harian: daftar({ who: duo, teks: s }), ikatan: daftar({ who: duo, delta: { type: 'NUMBER' } }), arsip: { type: 'ARRAY', items: s } } };
}
var IG_FORMAT = '## Format\nBalas HANYA JSON: {"catatan":[{"isi":"isi catatan lengkap, di bawah 500 huruf","title":"judul pendek","gist":"satu kalimat ringkas","id":"huruf-kecil-dengan-strip","jenis":"tentang-berta|kita|diri|cerita","who":"ngunguk|cegu|bersama"}],' +
  '"harian":[{"who":"ngunguk|cegu","teks":"…"}],"ikatan":[{"who":"ngunguk|cegu","delta":1}],"arsip":["id catatan lama"]}\n' +
  '"catatan" = patch "tulis" di atas, paling banyak 3, dan setiap kolomnya wajib diisi. Tulis hanya yang benar-benar ada di antrian. Kalau tidak ada yang layak diingat, "catatan" boleh kosong.';
function igJadiPatch_(o) {
  if (Array.isArray(o)) return o.map(igOp_);
  if (o && Array.isArray(o.patches)) return o.patches.map(igOp_);
  if (!o || !Array.isArray(o.catatan)) return null;
  return o.catatan.map(igOp_).concat((o.harian || []).map(igOp_), (o.ikatan || []).map(igOp_), (o.arsip || []).map(function (id) { return { op: 'arsip', id: String(id && id.id || id) }; }));
}
function igOp_(p) {
  if (!p || typeof p !== 'object' || p.op) return p;
  var o = { op: p.teks != null ? 'harian' : p.delta != null ? 'ikatan' : 'tulis' }; for (var k in p) o[k] = p[k]; return o;
}
/** ngGenerate_ hanya memberi 1024 token (termasuk "berpikir"), jadi jawaban panjang terpotong. Merapikan butuh lebih lega dan lebih tenang. */
function igMintaRapi_(model, id, prompt) {
  var minta = 'Rapikan antrian ingatan ini.', kunci = ngKey_(), coba = [], akhir = null;
  var dasar = { temperature: 0.3, maxOutputTokens: 4096 }, gabung = function (x) { var o = {}; [dasar, x].forEach(function (s) { for (var k in s) o[k] = s[k]; }); return o; };
  var json = { responseMimeType: 'application/json', responseSchema: igSkemaRapi_() };
  if (!model.gemma) {
    var sistem = { parts: [{ text: prompt }] }, isi = [{ role: 'user', parts: [{ text: minta }] }];
    coba.push({ systemInstruction: sistem, contents: isi, generationConfig: gabung({ responseMimeType: json.responseMimeType, responseSchema: json.responseSchema, thinkingConfig: { thinkingLevel: 'low' } }) });
    coba.push({ systemInstruction: sistem, contents: isi, generationConfig: gabung(json) });
  }
  coba.push({ contents: [{ role: 'user', parts: [{ text: prompt + '\n\n---\n\n' + minta }] }], generationConfig: gabung({}) });
  for (var i = 0; i < coba.length; i++) {
    var r = UrlFetchApp.fetch(NG_API + 'models/' + id + ':generateContent', { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': kunci }, payload: JSON.stringify(coba[i]), muteHttpExceptions: true });
    var kode = r.getResponseCode(), badan = r.getContentText();
    akhir = { ok: false, status: kode, body: badan };
    if (kode === 400 && i < coba.length - 1) continue;
    if (kode !== 200) return akhir;
    var k = (ngJSON_(badan, {}).candidates || [])[0], teks = k && k.content && k.content.parts ? k.content.parts.map(function (p) { return p.thought ? '' : (p.text || ''); }).join('') : '';
    return { ok: !!teks, status: kode, text: teks, body: teks ? '' : badan, selesai: k && k.finishReason };
  }
  return akhir;
}
/** Jawaban utuh, daftar tanpa bungkus, atau jawaban terpotong: ambil patch yang lengkap. null = tidak terbaca sama sekali. */
function igBacaPatch_(teks) {
  var o = ngLooseJSON(teks);
  var p = igJadiPatch_(o); if (p) return p;
  if (o && (o.op || o.isi)) return [igOp_(o)];
  var s = String(teks || ''), i = s.indexOf('['), out = [], dalam = 0, awal = -1, kutip = false; if (i < 0) return null;
  for (i++; i < s.length; i++) {
    var c = s[i];
    if (kutip) { if (c === '\\') i++; else if (c === '"') kutip = false; continue; }
    if (c === '"') kutip = true;
    else if (c === '{') { if (!dalam++) awal = i; }
    else if (c === '}' && dalam && !--dalam) { try { out.push(igOp_(JSON.parse(s.slice(awal, i + 1)))); } catch (e) {} }
  }
  return out.length ? out : null;
}
function igSama_(a, b) { return a.at === b.at && a.isi === b.isi; }
/** Baca antrean lagi sebelum menulis: pesan yang masuk selagi Gemini bekerja tidak boleh hilang. */
function igSisaAntrean_(selesai, ulangi) {
  igKunci_(function () {
    var q = ngJSON_(ngRead_('', 'antrian.json'), []);
    q = q.filter(function (x) { return !selesai.some(function (y) { return igSama_(x, y); }) && !ulangi.some(function (y) { return igSama_(x, y); }); });
    ngWrite_('', 'antrian.json', JSON.stringify(q.concat(ulangi), null, 1));
  });
}
function igSisihkan_(baris) {
  igKunci_(function () { ngWrite_('', 'antrian-gagal.json', JSON.stringify(ngJSON_(ngRead_('', 'antrian-gagal.json'), []).concat(baris).slice(-200), null, 1)); });
}
function igRapikan_(opsi) {
  var c = CacheService.getScriptCache();
  var q = ngJSON_(ngRead_('', 'antrian.json'), []); if (!q.length) return { ok: true, kosong: true };
  var g = ngJSON_(ngProps_().getProperty('NG_GUARD'), {});
  if (!opsi.paksa && g.last && Date.now() - g.last < NG_IDLE_MS) return { ok: true, tunggu: true };
  if (c.get('ig.rapikan')) return { ok: true, tunggu: true };
  c.put('ig.rapikan', '1', 300);
  try {
    var bagian = q.slice(0, IG_ISI_SEKALI), soul = ngSoul_(), idx = ngIndex_();
    var pick = ngPilih(idx, bagian.map(function (x) { return x.isi; }).join(' '), [], 'bersama', Date.now(), 6);
    var notes = pick.ids.map(function (id) { return { id: id, isi: ngNoteText_(id) }; });
    var prompt = ngTidyPrompt(soul, bagian, notes, idx).split('\n\n## Format\n')[0] + '\n\n' + IG_FORMAT;
    var run = ngTrickle_('latar', ngEstTokens(prompt), function (m, id) { return igMintaRapi_(m, id, prompt); });
    if (!run.ok) return { ok: false, sibuk: true };
    var daftar = igBacaPatch_(run.res.text), kini = ngNowIso_(), terbaca = !!daftar;
    var patches = igBetulkan_(daftar || []).filter(function (p) { return !(opsi.tanpaHarian && p && p.op === 'harian'); });
    var hasil = ngApplyPatches(idx, patches, kini), ditulis = Object.keys(hasil.writes);
    var kurang = hasil.rejected.filter(function (r) { return r.why === 'kolom kurang' || r.why === 'bukan objek'; }).length;
    if (!terbaca || (kurang && !ditulis.length)) {            // jawaban rusak: antrean dikembalikan, bukan dibuang
      Logger.log('Jawaban rusak (' + run.res.selesai + '): ' + String(run.res.text).slice(0, 400) + ' … ' + hasil.rejected.map(function (r) { return r.why; }).join(', '));
      var ulang = [], menyerah = [];
      bagian.forEach(function (x) { var y = {}; for (var k in x) y[k] = x[k]; y.coba = (x.coba || 0) + 1; (y.coba >= IG_COBA_MAX ? menyerah : ulang).push(y); });
      if (menyerah.length) igSisihkan_(menyerah.map(function (x) { return { at: kini, why: 'gagal ' + IG_COBA_MAX + ' kali', antrian: x }; }));
      igSisaAntrean_(bagian, ulang);
      return { ok: false, gagal: true, dicobaLagi: ulang.length, disisihkan: menyerah.length, model: run.model.nama };
    }
    ditulis.forEach(function (id) { ngWrite_('catatan', id + '.md', hasil.writes[id]); });
    hasil.archive.forEach(function (id) { var f = ngFile_('catatan', id + '.md'); if (f) f.moveTo(ngDir_('catatan/arsip')); });
    hasil.harian.forEach(function (h) { ngAppend_('buku-harian', ngToday_().slice(0, 7) + '.md', '- ' + ngToday_().slice(5) + ' · ' + igNama_(h.who) + ' · ' + h.teks); });
    ngSaveIndex_(hasil.index);
    if (hasil.rejected.length) igSisihkan_(hasil.rejected.map(function (r) { return { at: kini, why: r.why, patch: r.patch }; }));
    igSisaAntrean_(bagian, []);
    igAman_(igKenangan_);
    return { ok: true, ditulis: ditulis.length, diarsip: hasil.archive.length, ditolak: hasil.rejected.length, sisa: Math.max(0, q.length - bagian.length), model: run.model.nama };
  } finally { c.remove('ig.rapikan'); }
}
/** Dari editor: kenangan dibuat dari obrolan yang tersimpan (tanpa yang rahasia). Obrolan yang sudah pernah dipakai dilewati. */
function bangunUlangIngatan() {
  var p = igProps_(), dari = p.getProperty('IG_BANGUN') || '', akhir = dari, baru = [];
  var folder = folderAt_([SYS_NAME, 'ngunguk-cegu', 'obrolan'], false), it = folder ? folder.getFiles() : null;
  while (it && it.hasNext()) {
    var f = it.next(); if (!/\.jsonl$/.test(f.getName())) continue;
    f.getBlob().getDataAsString('UTF-8').split('\n').forEach(function (l) {
      var o = null; try { o = JSON.parse(l); } catch (e) { return; }
      if (!o || !o.at || o.at <= dari || o.ingat === false || !String(o.berta || '').trim()) return;
      if (o.at > akhir) akhir = o.at;
      baru.push({ at: o.at, jenis: 'tentang-berta', who: o.mode || 'bersama', isi: 'Berta bilang: ' + String(o.berta).slice(0, 800) });
    });
  }
  var dibaca = baru.length, gagal = ngJSON_(ngRead_('', 'antrian-gagal.json'), []), utuh = gagal.filter(function (x) { return x && x.antrian; });
  if (utuh.length) {                                          // yang pernah disisihkan ikut dicoba lagi
    baru = baru.concat(utuh.map(function (x) { delete x.antrian.coba; return x.antrian; }));
    ngWrite_('', 'antrian-gagal.json', JSON.stringify(gagal.filter(function (x) { return !(x && x.antrian); }), null, 1));
  }
  baru.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  if (baru.length) {
    igKunci_(function () { ngWrite_('', 'antrian.json', JSON.stringify(ngJSON_(ngRead_('', 'antrian.json'), []).concat(baru), null, 1)); });
    p.setProperty('IG_BANGUN', akhir);
  }
  igJiwa_();
  var r = null, putaran = 0, mulai = Date.now();
  do { r = igRapikan_({ paksa: true, tanpaHarian: true }); putaran++; Logger.log(JSON.stringify(r)); } while (!r.kosong && !r.sibuk && !r.tunggu && putaran < 12 && Date.now() - mulai < 240000);
  Logger.log('Obrolan dibaca: ' + dibaca + '. Kenangan sekarang: ' + ngIndex_().notes.filter(function (n) { return !n.archived && !n.forgotten; }).length);
  return { dibaca: dibaca, akhir: r };
}

/* ---------- kenangan (cermin dari INDEX.json + catatan/) ---------- */
function igKenangan_() {
  var baris = ngIndex_().notes.filter(function (n) { return !n.forgotten && !n.archived; }).map(function (n) {
    return { ID: n.id, Judul: n.title, Milik: igNama_(n.who), Jenis: n.jenis, Ringkas: n.gist, Isi: ngNoteText_(n.id), Disematkan: n.pinned ? 'ya' : '', Diperbarui: String(n.updated || '').slice(0, 10) };
  });
  igGantiIsi_('Kenangan', baris);
}
/** Tulis dulu, baru bersihkan sisanya: kalau terputus, isi lama tidak hilang. */
function igGantiIsi_(nama, baris) {
  var sh = igTab_(nama);
  igKunci_(function () {
    var lama = sh.getLastRow(); igTulisBaris_(sh, 2, baris);
    if (lama > baris.length + 1) sh.getRange(baris.length + 2, 1, lama - baris.length - 1, Math.max(1, sh.getLastColumn())).clearContent();
  });
}

/* ---------- progres yang bisa dibaca: esai, pelajaran, cadangan ---------- */
function igSimpan_(req) {
  var esai = Array.isArray(req.esai) ? req.esai.slice(0, 1000) : [], pel = Array.isArray(req.pelajaran) ? req.pelajaran.slice(0, 1000) : [], baru = 0;
  var she = igTab_('Esai Berta'), shp = igTab_('Pelajaran'), shc = igTab_('Cadangan harian');
  igKunci_(function () {
    // esai: jawaban yang berubah jadi versi baru, versi lama tetap ada
    var akhir = {}, rapi = function (s) { return String(s || '').replace(/\r/g, '').trim().replace(/^'+/, ''); };
    igBaca_(she).forEach(function (r) { var a = akhir[r.Kunci] || (akhir[r.Kunci] = { v: 0, semua: {} }); a.v = Math.max(a.v, Number(r.Versi) || 1); a.semua[rapi(r.Jawaban)] = true; });
    var tambah = [];
    esai.forEach(function (e) {
      var k = String(e.key || ''), t = String(e.jawab || '').replace(/\r/g, '').trim(); if (!k || !t) return;
      var a = akhir[k] || (akhir[k] = { v: 0, semua: {} }); if (a.semua[rapi(igSel_(t))]) return;
      a.v++; a.semua[rapi(igSel_(t))] = true;
      tambah.push({ Kunci: k, Tanggal: e.at, Unit: e.unit, Pelajaran: e.judul, Pertanyaan: e.q, Jawaban: t, Versi: a.v, Dicatat: igWaktu_() });
    });
    igTulisBaris_(she, she.getLastRow() + 1, tambah); baru = tambah.length;
    // pelajaran: gabungan, tidak pernah berkurang
    var ada = {}; igBaca_(shp).forEach(function (r) { if (r.ID) ada[r.ID] = r; });
    var tp = [];
    pel.forEach(function (l) {
      var o = { ID: String(l.id || ''), Unit: l.unit, Pelajaran: l.judul, Selesai: 'ya', 'Nilai terbaik': String(l.best == null ? '' : l.best), Tanggal: String(l.at || '') }; if (!o.ID) return;
      var r = ada[o.ID];
      if (!r) tp.push(o);
      else if (r['Nilai terbaik'] !== o['Nilai terbaik'] || r.Tanggal !== o.Tanggal) { igUbah_(shp, r._r, 'Nilai terbaik', o['Nilai terbaik']); igUbah_(shp, r._r, 'Tanggal', o.Tanggal); }
    });
    igTulisBaris_(shp, shp.getLastRow() + 1, tp);
    // satu baris per hari
    var hari = igWaktu_(null, 'yyyy-MM-dd'), f = fileAt_(SYS_NAME + '/cadangan/progress ' + hari + '.json');
    var c = { Tanggal: hari, 'Pelajaran selesai': String(pel.length), XP: String(Number(req.xp) || 0), 'Jawaban esai': String(esai.length), 'Soal diulang': String(Number(req.ulang) || 0), 'Berkas cadangan': f ? f.getUrl() : '', 'Terakhir disimpan': igWaktu_() };
    var hariIni = igBaca_(shc).filter(function (r) { return r.Tanggal === hari; })[0];
    igTulisBaris_(shc, hariIni ? hariIni._r : shc.getLastRow() + 1, [c]);
  });
  return { ok: true, esaiBaru: baru };
}

/* ---------- hafalan untuk Bot (js/hafalan.js) ----------
 * Pasangan "Berta bertanya, mereka menjawab" dari tab Obrolan, terbaru lebih dulu, dan ringkasan tab Kenangan. Rahasia ada di berkas lain, jadi tidak ikut.
 * Topik yang sudah Berta lupakan disaring. Satu obrolan bisa dicabut dari hafalan: tambah kolom "Bot" di tab Obrolan dan isi "tidak" di baris Berta. */
var IG_HAFAL_BARIS = 3000, IG_HAFAL_MAX = 400;
function igHafalan_() {
  var sh = igTab_('Obrolan'), n = sh.getLastRow(), out = [], idx = typeof ngIndex_ === 'function' ? ngIndex_() : { notes: [] };
  var lupa = idx.notes.filter(function (x) { return x.forgotten; }).map(function (x) { return ngWords(x.title + ' ' + (x.gist || '')); });
  var terlupa = function (teks) { var w = ngWords(teks); return lupa.some(function (f) { var k = f.filter(function (x) { return w.indexOf(x) >= 0; }).length; return k >= 3 || (f.length && k / f.length > 0.6); }); };
  if (n > 1) {
    var kol = igKolom_(sh), dari = Math.max(2, n - IG_HAFAL_BARIS + 1), kini = null, semua = [];
    sh.getRange(dari, 1, n - dari + 1, kol.length).getDisplayValues().forEach(function (r) {
      var o = {}; kol.forEach(function (k, i) { if (k) o[k] = igLepas_(r[i]); });
      if (o.Siapa === 'Berta') { kini = { id: o.ID, at: Number(String(o.ID).slice(1)) || 0, q: String(o.Teks || '').trim(), b: [], ikut: igAktif_(o.Bot) }; semua.push(kini); }
      else if (kini && o.ID === kini.id && (o.Siapa === 'Ngunguk' || o.Siapa === 'Cegu')) kini.b.push({ s: o.Siapa.toLowerCase(), x: String(o.Teks || '').slice(0, 320) });
    });
    for (var i = semua.length - 1; i >= 0 && out.length < IG_HAFAL_MAX; i--) {
      var p = semua[i]; if (!p.ikut || !p.q || p.q.length > 240 || !p.b.length || terlupa(p.q + ' ' + p.b.map(function (x) { return x.x; }).join(' '))) continue;
      out.push({ at: p.at, q: p.q, b: p.b.slice(0, 3) });
    }
  }
  return { ok: true, pasangan: out, kenangan: idx.notes.filter(function (x) { return !x.forgotten && !x.archived; }).map(function (x) { return { j: x.title, r: x.gist, m: x.who }; }) };
}

/* ---------- pintu masuk dari Code.gs ---------- */
function igRoute_(action, req, who) {
  var adaNgobrol = typeof ngobrolRoute_ === 'function';
  if (action === 'ingatan.dialog') return { ok: true, dialog: igDialog_() };
  if (action === 'ingatan.simpan') return igSimpan_(req);
  if (action === 'rahasia.daftar') return igDaftarRahasia_();
  if (action === 'ingatan.hafalan') return igHafalan_();
  if (!adaNgobrol) return null;
  if (action === 'rahasia.izin') return igIzinRahasia_(req);
  if (action === 'ngobrol' || action === 'ngobrol.catat') return igNgobrol_(action, req, who);
  if (action === 'ngobrol.rapikan') {
    igJiwa_(); igAman_(igSerapRahasia_);
    return igRapikan_({ paksa: !!req.paksa });
  }
  if (action === 'memori.lupakan' || action === 'memori.sematkan') { var m = ngobrolRoute_(action, req, who); if (m && m.ok) igAman_(igKenangan_); return m; }
  return null;
}

/* ---------- sekali jalan dari editor ---------- */
/** Meminta izin Sheets, menyiapkan kedua berkas, dan memindahkan obrolan lama. Aman dijalankan lagi. */
function pasangIngatan() {
  Object.keys(IG_TAB).forEach(function (n) { igTab_(n); });
  igTab_('Rahasia');
  var n = igImporLama_();
  n.rahasia += igImporTertunda_();
  if (typeof ngobrolRoute_ === 'function') igAman_(igKenangan_);
  ['ig.segar', 'ig.dasar', 'ig.dialog'].forEach(function (k) { CacheService.getScriptCache().remove(k); });
  Logger.log('Siap. Obrolan lama masuk: ' + n.biasa + ', rahasia: ' + n.rahasia);
  Logger.log('Ingatan: ' + igBuka_(false).getUrl());
  Logger.log('Rahasia: ' + igBuka_(true).getUrl());
  return n;
}
/** Arsip lama obrolan/*.jsonl -> tab Obrolan; yang bertanda "jangan diingat" -> berkas Rahasia. Arsipnya tidak diubah. */
function igImporLama_() {
  var p = igProps_(), dari = p.getProperty('IG_IMPOR') || '', sampai = p.getProperty('IG_MULAI') || '9999', akhir = dari, biasa = [], rahasia = [], n = { biasa: 0, rahasia: 0 };
  var folder = folderAt_([SYS_NAME, 'ngunguk-cegu', 'obrolan'], false); if (!folder) return n;
  var it = folder.getFiles(), berkas = []; while (it.hasNext()) { var f = it.next(); if (/\.jsonl$/.test(f.getName())) berkas.push(f); }
  berkas.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
  berkas.forEach(function (f) {
    f.getBlob().getDataAsString('UTF-8').split('\n').forEach(function (l) {
      var o = null; try { o = JSON.parse(l); } catch (e) { return; }
      if (!o || !o.at || o.at <= dari || o.at >= sampai) return;
      if (o.at > akhir) akhir = o.at;
      var at = new Date(o.at), m = /^\[Belajar · ([^\]]*)\] ([\s\S]*)$/.exec(o.berta || '');
      if (o.ingat === false) { rahasia = rahasia.concat(igBarisRahasia_(at, o.mode, o.berta, o.balasan)); n.rahasia++; }
      else { biasa = biasa.concat(igBarisObrolan_(at, m ? 'Belajar: ' + m[1] : 'Ngobrol', o.mode, m ? m[2] : o.berta, o.balasan, o.model)); n.biasa++; }
    });
  });
  igTambah_('Rahasia', rahasia); igTambah_('Obrolan', biasa);
  if (akhir) p.setProperty('IG_IMPOR', akhir);
  return n;
}
/** Rahasia yang sempat ditulis saat izin Sheets belum ada. Setelah masuk, berkasnya hanya diganti nama. */
function igImporTertunda_() {
  var f = typeof ngFile_ === 'function' ? ngFile_('rahasia', 'tertunda.jsonl') : null; if (!f) return 0;
  var baris = [], n = 0;
  f.getBlob().getDataAsString('UTF-8').split('\n').forEach(function (l) { try { var o = JSON.parse(l); baris = baris.concat(igBarisRahasia_(new Date(o.at), o.mode, o.berta, o.balasan)); n++; } catch (e) {} });
  igTambah_('Rahasia', baris);
  f.setName('sudah masuk ' + igWaktu_(null, 'yyyy-MM-dd HHmmss') + '.jsonl');
  return n;
}
