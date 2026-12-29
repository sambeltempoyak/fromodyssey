// Kotak obrolan yang melayang di atas Mata Jitu (1.32). Dibuka dari kapsul Ngobrol di halaman depan (js/depan.js).
// Pesan Berta di kanan, jawaban Ngunguk & Cegu di kiri, tepat di atas kepala mereka; latarnya tetap air terjun.
// Yang menjawab dipilih di menu kiri atas (js/pilih-model.js): Otomatis (bawaan), satu model Claude, satu model Gemini (lewat server Drive yang sama dengan halaman #/ngobrol), atau Bot (hafalan, js/obrol-bot.js, tanpa internet).
// Model yang bisa dipilih datang dari server (ngobrol.versi, apps-script/Claude.gs). Kalau jatah bulanannya habis, server sendiri yang pindah ke Gemini.
// Riwayatnya satu dengan halaman #/ngobrol (kunci fromodyssey.ngobrol, bentuknya tidak diubah). Buku Kenangan dan laci Rahasia tetap di halaman itu.
// Yang ditulis untuk Bot tinggal di perangkat ini dan tidak ikut terkirim ke Gemini sebagai konteks (tandaiLokal di js/ingatan.js).
import { WHO } from '../lib/ngunguk-cegu/lines.js';
import { esc } from './util.js';
import { connected } from './drive.js';
import { apiNgobrol, hafalan, kalimatJatah, kalimatPakai, muatHafalan, tambahHafalan, tandaiLokal } from './ingatan.js';
import { konteksUcapan } from './asisten.js';
import { jawabBot } from './obrol-bot.js';
import { muatPakai } from './pakai.js';
import { AUTO, dariSimpanan, kelompok, namaPilihan, pilihOtomatis, untukServer } from './pilih-model.js';

const KUNCI = 'fromodyssey.ngobrol', KUNCI_MESIN = 'fromodyssey.obrol';      // riwayat bersama halaman #/ngobrol · pilihan mesin di kotak ini
const IKON = {
  buku: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5c2.6-1 5.3-1 8 .6 2.7-1.6 5.4-1.6 8-.6v12.6c-2.6-1-5.3-1-8 .6-2.7-1.6-5.4-1.6-8-.6zM12 6.1v12.6"/></svg>',
  tutup: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  gembok: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/></svg>',
  kirim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12L20 4.5l-4.6 15-3.6-6.2zM11.8 13.3L20 4.5"/></svg>',
};
const KET = {
  auto: 'Otomatis: hal ringan dijawab Bot, selebihnya Claude, lalu Gemini. Mereka mengingat obrolannya; tekan gembok untuk pesan rahasia.',
  bot: 'Bot menjawab dari hafalan dan dari obrolan kalian yang dulu dengan AI. Pesanmu tidak dikirim ke mana pun.',
  claude: 'Claude menjawab lewat Drive aplikasi ini, dan mereka mengingat obrolannya. Kalau jatah Claude bulan ini habis, Gemini yang meneruskan. Tekan gembok untuk pesan rahasia.',
  gemini: 'Gemini menjawab lewat Drive aplikasi ini, dan mereka mengingat obrolannya. Tekan gembok untuk pesan rahasia.',
};
const jepit = (x, a, b) => Math.max(a, Math.min(b, x)), jeda = ms => new Promise(r => setTimeout(r, ms));
const baca = () => { try { const s = JSON.parse(localStorage.getItem(KUNCI) || 'null'); return s && typeof s === 'object' ? s : {}; } catch (_) { return {}; } };
/** Baca, ubah, simpan sekaligus, supaya yang ditulis halaman #/ngobrol di tab lain tidak tertimpa. Kunci lain di dalamnya (rumah, mode, goda, …) tidak disentuh. */
const ubah = f => { const s = baca(); s.v = s.v || 1; s.log = Array.isArray(s.log) ? s.log : []; s.events = Array.isArray(s.events) ? s.events : []; f(s); try { localStorage.setItem(KUNCI, JSON.stringify(s)); } catch (_) {} return s; };
const NAMA = { auto: 'Mereka', bot: 'Bot', gemini: 'Gemini', claude: 'Claude' }, lewatServer = m => m !== 'bot';
/** {v: 2, mesin, model}: pilihan Berta. */
const simpanan = () => { try { return JSON.parse(localStorage.getItem(KUNCI_MESIN) || 'null') || {}; } catch (_) { return {}; } };
const simpan = o => { try { localStorage.setItem(KUNCI_MESIN, JSON.stringify({ ...simpanan(), ...o })); } catch (_) {} };

/**
 * Pasang kotak obrolan di dalam halaman depan.
 * o.ulah() → Ulah | null (boneka di air terjun) · o.dunia() → Dunia | null · o.tutup() · o.main() (membuka permainan buah)
 * → { bingkai(dt), destroy() }
 */
export function bukaObrolan(induk, o) {
  const el = document.createElement('section'); el.className = 'dp-obrol'; el.setAttribute('aria-label', 'Ngobrol dengan Ngunguk dan Cegu');
  el.innerHTML = `<header class="ob-atas">
      <button type="button" class="ob-pilih" aria-haspopup="menu" aria-expanded="false" title="Pilih siapa yang menjawab"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      <a class="ob-bulat" href="#/ngobrol" aria-label="Buku Kenangan dan Rahasia" title="Buku Kenangan dan Rahasia">${IKON.buku}</a>
      <button type="button" class="ob-bulat ob-tutup" aria-label="Tutup obrolan" title="Tutup obrolan">${IKON.tutup}</button>
    </header>
    <div class="ob-log" role="log" aria-live="polite" aria-label="Obrolan" tabindex="0"><div class="ob-isi"></div></div>
    <div class="ob-sela" aria-hidden="true"></div>
    <form class="ob-form" autocomplete="off">
      <button type="button" class="ob-bulat ob-kunci" aria-pressed="false" aria-label="Pesan rahasia: dijawab, tapi tidak diingat" title="Pesan rahasia: dijawab, tapi tidak diingat">${IKON.gembok}</button>
      <textarea class="ob-in" rows="1" maxlength="1000" placeholder="Tulis sesuatu…" aria-label="Pesan untuk Ngunguk dan Cegu" enterkeyhint="send"></textarea>
      <button type="submit" class="ob-bulat ob-kirim" aria-label="Kirim" title="Kirim">${IKON.kirim}</button>
    </form>
    <button type="button" class="ob-pakai" aria-expanded="false" title="Siapa yang menjawab terakhir dan tokennya. Ketuk untuk semua batas pemakaian"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>
    <section class="ob-panel" role="dialog" aria-label="Pemakaian AI" hidden><header><h2>Pemakaian AI</h2><button type="button" class="ob-bulat" aria-label="Tutup pemakaian" title="Tutup pemakaian">${IKON.tutup}</button></header><div class="pk" aria-live="polite" tabindex="0"></div></section>
    <div class="ob-menu" role="menu" aria-label="Siapa yang menjawab" hidden></div>`;
  induk.append(el);
  const $ = s => el.querySelector(s), log = $('.ob-log'), isi = $('.ob-isi'), sela = $('.ob-sela'), form = $('.ob-form'), masuk = $('.ob-in'), kunci = $('.ob-kunci'), atas = $('.ob-atas'), tombolPilih = $('.ob-pilih'), menu = $('.ob-menu');
  let hidup = true, sibuk = false, mesin = 'auto', model = '', versi = null, gantiLama = '', bagian = null, alasanLama = '', giliran = Math.random() < .5 ? 'ngunguk' : 'cegu', bingung = 0, tinggiSela = -1, konteks = null, konteksPada = 0, suasana = 0;
  const rig = w => { const u = o.ulah(); return u ? u.R[w] : null; }, keBawah = () => { log.scrollTop = log.scrollHeight; };

  /* ---------- menulis ke layar ---------- */
  function pesan(role, teks) {
    const p = document.createElement('div'); p.className = 'ob-pesan ' + role;
    p.innerHTML = (role === 'berta' ? '' : `<b>${esc(WHO[role].short)}</b>`) + `<p>${esc(teks)}</p>`; isi.append(p); keBawah(); return p;
  }
  function catatan(html) { const p = document.createElement('p'); p.className = 'ob-catatan'; p.innerHTML = html; isi.append(p); keBawah(); return p; }
  function tombolAksi(aksi) {
    isi.querySelectorAll('.ob-aksi').forEach(x => x.remove()); if (!aksi || !aksi.length) return;
    const d = document.createElement('div'); d.className = 'ob-aksi';
    d.innerHTML = aksi.map(a => a.href ? `<a class="ob-chip" href="${esc(a.href)}">${esc(a.label)}</a>` : `<button type="button" class="ob-chip" data-act="${esc(a.act)}">${esc(a.label)}</button>`).join(''); isi.append(d); keBawah();
  }
  const catat = (role, text) => ubah(s => { s.log.push({ role, text, at: Date.now() }); s.log = s.log.slice(-40); });

  /* ---------- siapa yang menjawab ---------- */
  const daftar = () => kelompok(versi, connected(), kalimatJatah(bagian)), pakaiAI = () => lewatServer(mesin) && connected();
  function pilih(p, diam) {
    if ((p.mesin === 'gemini' || p.mesin === 'claude') && !connected()) p = AUTO;
    const beda = p.mesin !== mesin || p.model !== model; mesin = p.mesin; model = p.model; gantiLama = alasanLama = '';
    tombolPilih.querySelector('span').textContent = namaPilihan(p, daftar()); tombolPilih.setAttribute('aria-label', 'Yang menjawab: ' + namaPilihan(p, daftar()));
    if (!diam && beda) keterangan();
    tulisPakai(); kunci.hidden = !pakaiAI(); if (kunci.hidden) kunci.setAttribute('aria-pressed', 'false');
    if (!diam) simpan({ v: 2, mesin, model });
  }
  const keterangan = () => catatan(lewatServer(mesin) && !connected() ? 'Kamu belum masuk, jadi Bot yang menjawab. <a href="#/settings">Masuk dulu</a> supaya Claude dan Gemini bisa ikut.' : esc(KET[mesin]));
  /** Baris kecil di bawah kotak tulis. Tanpa p: hanya pilihannya; sesudah dijawab: model yang sungguh menjawab. */
  function tulisPakai(p) { $('.ob-pakai span').textContent = kalimatPakai(p) || (!pakaiAI() ? 'Bot · hafalan, tanpa token' : [namaPilihan({ mesin, model }, daftar()), mesin === 'gemini' ? '' : kalimatJatah(bagian)].filter(Boolean).join(' · ')); }
  /** Tanya server sekali tiap kotaknya dibuka: model apa saja yang ada, dan sisa jatahnya. */
  async function tanyaServer() {
    if (!connected()) return; const v = await apiNgobrol('ngobrol.versi', {}); if (!hidup || !v || !v.ok) return; versi = v;
    const baru = bagian === null && v.claude && typeof v.claude.bagian === 'number'; if (baru) bagian = v.claude.bagian;
    const ada = daftar().some(k => k.isi.some(x => x.mesin === mesin && x.model === model && !x.mati)); if (!ada) { pilih(AUTO, true); keterangan(); }      // modelnya sudah tidak ada di server; pilihannya tetap tersimpan
    else { tombolPilih.querySelector('span').textContent = namaPilihan({ mesin, model }, daftar()); if (baru && !sibuk) tulisPakai(); }
    if (!menu.hidden) isiMenu();
  }
  function isiMenu() {
    menu.innerHTML = daftar().map(k => `<div role="group"${k.judul ? ` aria-label="${esc(k.judul)}"` : ''}>${k.judul ? `<p>${esc(k.judul)}${k.sisi ? `<small>${esc(k.sisi)}</small>` : ''}</p>` : ''}${k.isi.map(x => {
      const on = x.mesin === mesin && x.model === model; return `<button type="button" role="menuitemradio" aria-checked="${on}" tabindex="-1" data-mesin="${x.mesin}" data-model="${esc(x.model)}"${x.mati ? ' disabled' : ''}><b>${esc(x.nama)}</b>${x.ket ? `<small>${esc(x.ket)}</small>` : ''}</button>`; }).join('')}</div>`).join('')
      + (connected() ? '' : '<p class="ob-menu-ket">Claude dan Gemini perlu masuk dulu, di <a href="#/settings">halaman Aku</a>.</p>');
  }
  function bukaMenu(ya, fokus = true) {
    menu.hidden = !ya; tombolPilih.setAttribute('aria-expanded', String(ya)); if (!ya) { if (fokus) tombolPilih.focus({ preventScroll: true }); return; }
    if (!panel.hidden) bukaPanel(false); isiMenu(); (menu.querySelector('[aria-checked=true]') || menu.querySelector('button')).focus({ preventScroll: false });
  }
  tombolPilih.addEventListener('click', () => bukaMenu(menu.hidden));
  menu.addEventListener('click', e => { const b = e.target.closest('[data-mesin]'); if (!b || b.disabled || sibuk) return; bukaMenu(false); pilih({ mesin: b.dataset.mesin, model: b.dataset.model }); });
  menu.addEventListener('keydown', e => {
    const a = [...menu.querySelectorAll('button:not(:disabled)')], i = a.indexOf(document.activeElement), ke = { ArrowDown: (i + 1) % a.length, ArrowUp: (i + a.length - 1) % a.length, Home: 0, End: a.length - 1 }[e.key];
    if (ke !== undefined) { e.preventDefault(); a[ke].focus(); } else if (e.key === 'Tab') bukaMenu(false);
  });
  el.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !tombolPilih.contains(e.target)) bukaMenu(false, false); });
  kunci.addEventListener('click', () => { const on = kunci.getAttribute('aria-pressed') !== 'true'; kunci.setAttribute('aria-pressed', String(on)); masuk.placeholder = on ? 'Pesan rahasia…' : 'Tulis sesuatu…'; masuk.focus({ preventScroll: true }); });
  $('.ob-tutup').addEventListener('click', () => o.tutup());
  /* ---------- panel pemakaian: di atas obrolan, dibuka dari baris di bawah kotak tulis ---------- */
  const panel = $('.ob-panel'), tombolPakai = $('.ob-pakai');
  function bukaPanel(ya) { if (ya && !menu.hidden) bukaMenu(false, false); panel.hidden = !ya; tombolPakai.setAttribute('aria-expanded', String(ya)); if (ya) { if (connected()) muatPakai($('.pk')); else $('.pk').innerHTML = '<p class="pk-ket">Masuk dulu di <a href="#/settings">halaman Aku</a> supaya pemakaiannya terbaca. Bot tidak memakai jatah apa pun.</p>'; panel.querySelector('button').focus({ preventScroll: true }); } else tombolPakai.focus({ preventScroll: true }); }
  tombolPakai.addEventListener('click', () => bukaPanel(panel.hidden)); panel.querySelector('button').addEventListener('click', () => bukaPanel(false));
  el.addEventListener('keydown', e => { if (e.key === 'Escape' && !(panel.hidden && menu.hidden)) { e.preventDefault(); e.stopPropagation(); if (menu.hidden) bukaPanel(false); else bukaMenu(false); } }, true);

  /* ---------- satu giliran ---------- */
  const ctxBot = async () => { const t = performance.now(); if (!konteks || t - konteksPada > 60000) { konteksPada = t; try { konteks = await konteksUcapan(); } catch (_) { konteks = { hour: new Date().getHours() }; } } return { ...konteks, hour: new Date().getHours() }; };
  const alasan = r => { const e = String((r && r.error) || ''); return /masuk|sesi|login|sign/i.test(e) ? 'Sesi Drive-mu habis. <a href="#/settings">Masuk lagi</a> supaya ' + NAMA[mesin] + ' bisa menjawab.' : r && r.sibuk ? 'Mereka sedang penuh.' : NAMA[mesin] + ' belum bisa dihubungi.'; };
  async function lewatDrive(teks, turns, rahasia) {
    const s = baca(), payload = { ...untukServer({ mesin, model }), mode: 'bersama', text: teks, turns, hour: new Date().getHours(), ingat: !rahasia, rumah: { ...(s.rumah || {}), peristiwa: (s.events || []).slice(-3) } };
    let res = await apiNgobrol('ngobrol', payload);
    if (res && res.ok && res.jalur === 'live' && res.token) {      // model utama penuh: lewat jalur suara, lalu dicatat server
      const { liveTurn } = await import('../lib/ngunguk-cegu/ngobrol/live.js'), raw = await liveTurn({ token: res.token, model: res.model, turns, text: teks });
      res = await apiNgobrol('ngobrol.catat', { ...payload, raw, model: res.nama || res.model });
    }
    return res;
  }
  async function kirim(teks, o2) {
    teks = String(teks || '').trim(); if (!teks || sibuk || !hidup) return; sibuk = true; el.classList.add('menunggu'); tombolAksi(null);
    try { await giliranBerta(teks, o2); }
    catch (e) { console.warn('obrol', e); if (hidup) { for (const w of ['ngunguk', 'cegu']) rig(w)?.setState('idle'); catatan('Waduh, ada yang tersandung. Coba kirim sekali lagi, ya.'); } }      // apa pun yang gagal, kotaknya tidak boleh macet
    finally { isi.querySelectorAll('.mikir').forEach(x => x.remove()); sibuk = false; el.classList.remove('menunggu'); }
  }
  async function giliranBerta(teks, { paksa } = {}) {
    const rahasia = pakaiAI() && !paksa && kunci.getAttribute('aria-pressed') === 'true', auto = mesin === 'auto' && pakaiAI() && !paksa;
    const lewat = paksa || !pakaiAI() || (auto && !rahasia && pilihOtomatis(teks, { hafalan: hafalan(), baru: (baca().log || []).slice(-20).filter(m => m.role === 'berta').map(m => m.text) }) === 'bot') ? 'bot' : mesin;
    const turns = (baca().log || []).slice(-8).map(m => ({ role: m.role, text: m.text }));
    pesan('berta', teks).classList.toggle('rahasia', rahasia); catat('berta', teks);
    for (const w of ['ngunguk', 'cegu']) rig(w)?.setState('think');
    const mikir = document.createElement('div'); mikir.className = 'ob-pesan mikir'; mikir.setAttribute('role', 'status'); mikir.setAttribute('aria-label', 'Ngunguk dan Cegu sedang berpikir'); mikir.innerHTML = '<span class="ob-titik" aria-hidden="true"><i></i><i></i><i></i></span>'; isi.append(mikir); keBawah();
    let balasan = null, aksi = [], lokal = [];
    if (lewatServer(lewat)) {
      let res = null; try { res = await lewatDrive(teks, turns, rahasia); } catch (e) { res = { ok: false, error: String((e && e.message) || e) }; }
      if (!hidup) return;
      if (res && res.ok && Array.isArray(res.balasan) && res.balasan.some(b => WHO[b.siapa] && b.teks)) { balasan = res.balasan.filter(b => WHO[b.siapa] && b.teks); ubah(s => { s.events = []; });
        if (!rahasia) tambahHafalan(teks, balasan);
        if (res.pakai && typeof res.pakai.bagian === 'number') bagian = res.pakai.bagian; tulisPakai(res.pakai || (res.jalur === 'live' ? { nama: 'Gemini Live' } : { nama: res.model }));
        const a = lewat !== 'gemini' ? res.bukanClaude || '' : '', nama = (res.pakai && res.pakai.nama) || res.nama || res.model, ganti = lewat === 'gemini' && model && nama && nama !== model ? nama : '';
        if (ganti && ganti !== gantiLama) catatan(esc(`${model} sedang penuh, jadi ${ganti} yang menjawab.`)); gantiLama = ganti; if (a && a !== alasanLama) catatan(a === 'habis' ? 'Jatah Claude bulan ini sudah habis, jadi Gemini yang menjawab sampai awal bulan depan.' : 'Claude sedang tidak bisa dihubungi, jadi Gemini yang menjawab dulu.'); alasanLama = a; }
      else catatan(alasan(res) + ' Bot yang menjawab dulu.');
    } else { if (!auto) lokal.push(teks); await jeda(420 + Math.random() * 380); if (!hidup) return; }
    if (!balasan) {
      const j = jawabBot(teks, await ctxBot(), { utama: giliran, paksa, bingung, hafalan: hafalan() }); if (!hidup) return;
      $('.ob-pakai span').textContent = !j.ingatan ? 'Bot · hafalan, tanpa token' : j.ingatan.jenis === 'kenangan' ? 'Bot · dari kenangan, tanpa token' : `Bot · dari obrolan ${j.ingatan.at ? new Date(j.ingatan.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'dulu'}, tanpa token`;
      balasan = j.balasan; aksi = j.aksi; if (j.niat === 'lain') bingung++; giliran = giliran === 'ngunguk' ? 'cegu' : 'ngunguk'; if (!auto) lokal.push(...balasan.map(b => b.teks));      // di Otomatis obrolannya satu: AI boleh tahu yang tadi dijawab Bot
    }
    if (lokal.length) tandaiLokal(lokal);
    mikir.remove(); for (const w of ['ngunguk', 'cegu']) rig(w)?.setState('idle');
    for (let i = 0; i < balasan.length; i++) {      // satu per satu: yang bicara mulutnya bergerak; yang berikutnya menunggu sebentar, tidak sampai kalimatnya habis
      if (!hidup) return; const b = balasan[i], r = rig(b.siapa), akhir = i === balasan.length - 1; pesan(b.siapa, b.teks).classList.toggle('rahasia', rahasia); catat(b.siapa, b.teks);
      if (r) { if (b.gerak) try { r.fidget(b.gerak); } catch (_) {} const senang = ['senang', 'bangga', 'jahil'].includes(b.rasa), selesai = r.say(b.teks).catch(() => {}).then(() => { if (hidup && senang && r.state === 'idle') r.setState('happy'); }); if (!akhir) await Promise.race([selesai, jeda(1300)]); }
      if (!akhir) await jeda(r ? 240 : 420);
    }
    if (!hidup) return; tombolAksi(aksi); clearTimeout(suasana); suasana = setTimeout(() => { for (const w of ['ngunguk', 'cegu']) { const r = rig(w); if (r && r.state === 'happy') r.setState('idle'); } }, 2600);
    if (rahasia) { kunci.setAttribute('aria-pressed', 'false'); masuk.placeholder = 'Tulis sesuatu…'; }
  }
  form.addEventListener('submit', e => { e.preventDefault(); const t = masuk.value; if (!t.trim() || sibuk) return; masuk.value = ''; ukurTulisan(); kirim(t); });
  masuk.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } e.stopPropagation(); if (e.key === 'Escape') o.tutup(); });
  const ukurTulisan = () => { masuk.style.height = 'auto'; masuk.style.height = Math.min(112, masuk.scrollHeight + 2) + 'px'; };
  masuk.addEventListener('input', ukurTulisan);
  isi.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || sibuk) return; const a = b.dataset.act;
    if (a === 'main') { o.tutup(); o.main(); } else if (a === 'joke' || a === 'fact') kirim(b.textContent, { paksa: a === 'joke' ? 'lelucon' : 'fakta' });
  });

  /* ---------- letak: di dalam layar yang terlihat (papan ketik HP), boneka tepat di atas kotak tulis ---------- */
  const vv = window.visualViewport, ukur = () => { if (!vv) return; el.style.top = vv.offsetTop + 'px'; el.style.height = vv.height + 'px'; keBawah(); };
  if (vv) { vv.addEventListener('resize', ukur); vv.addEventListener('scroll', ukur); ukur(); }
  function bingkai() {
    const u = o.ulah(), d = o.dunia(); if (!hidup || !u || !d || !d.mata) return;
    const k = d.canvas.getBoundingClientRect(), f = form.getBoundingClientRect(), rakit = d.proyeksi(u.letak('cegu', 'rakit')), c = u.diLayar('cegu'); if (!rakit || !c || !k.height) return;
    d.turunKe = jepit(d.turun + (f.top - k.top - 16 - rakit.y) / k.height, -.6, .7);      // kameranya bergeser sampai rakitnya tepat di atas kotak tulis
    const t = Math.round(c.tinggi * 1.72 + 22); if (Math.abs(t - tinggiSela) > 2) { const diBawah = log.scrollHeight - log.scrollTop - log.clientHeight < 40; tinggiSela = t; sela.style.height = t + 'px'; if (diBawah) keBawah(); }
    u.kotak = { l: 4, t: atas.getBoundingClientRect().bottom - k.top, r: k.width - 4, b: f.top - k.top - 2 };
  }

  /* ---------- mulai ---------- */
  const lama = (baca().log || []).slice(-12).filter(m => m && (m.role === 'berta' || WHO[m.role]) && m.text);
  for (const m of lama) pesan(m.role, m.text).classList.add('lama');
  pilih(dariSimpanan(simpanan()), true); keterangan();
  tanyaServer().catch(() => {}); muatHafalan();
  if (!lama.length) kirimSapaan();
  function kirimSapaan() {      // obrolan pertama: mereka yang menyapa dulu (dari hafalan, tidak dicatat)
    ctxBot().then(c => { if (!hidup || isi.querySelector('.ob-pesan')) return; const j = jawabBot('halo', c, { utama: 'ngunguk' }); for (const b of j.balasan) pesan(b.siapa, b.teks); const r = rig(j.balasan[0].siapa); if (r) { r.setState('happy'); r.say(j.balasan[0].teks).catch(() => {}); } });
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => hidup && masuk.focus({ preventScroll: true }), 60);
  keBawah();

  return {
    bingkai, el,
    destroy() { hidup = false; clearTimeout(suasana); if (vv) { vv.removeEventListener('resize', ukur); vv.removeEventListener('scroll', ukur); } for (const w of ['ngunguk', 'cegu']) { const r = rig(w); if (r && r.state !== 'idle') r.setState('idle'); } el.remove(); },
  };
}
