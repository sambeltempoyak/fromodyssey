// Pemakaian AI di dalam aplikasi (1.45): Claude per bulan, Gemini per hari, pesan per hari, masing-masing dengan batas dan waktu pulihnya, lalu jawaban terakhir.
// Angkanya dari server (clMeter_ di apps-script/Claude.gs). Dipakai kotak obrolan (js/obrol.js) dan halaman Ngobrol (js/ngobrol.js).
import { esc } from './util.js';
import { apiNgobrol } from './ingatan.js';

const angka = x => Number(x || 0).toLocaleString('id-ID'), dolar = x => '$' + Number(x || 0).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const HARI = 86400000, jam = d => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
/** "pulih pukul 15.00", "pulih besok 08.00", "pulih 1 Januari" menurut jam di perangkat ini. */
export function kapanPulih(ms, kini = Date.now()) {
  if (!ms) return ''; const d = new Date(ms), k = new Date(kini), awal = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), beda = Math.round((awal(d) - awal(k)) / HARI);
  return beda <= 0 ? `pulih pukul ${jam(d)}` : beda === 1 ? `pulih besok ${jam(d)}` : `pulih ${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}`;
}
export const persen = (n, batas) => batas > 0 ? Math.min(100, n / batas * 100) : 0;
const tulisPersen = p => p > 0 && p < 1 ? '<1%' : Math.floor(p) + '%';
function baris(nama, ket, p, sampai, kecil) {
  const t = p >= 100 ? 'habis' : p >= 75 ? 'hampir' : '';
  return `<div class="pk-baris ${t}${kecil ? ' kecil' : ''}"><p><b>${esc(nama)}</b><span>${esc(kapanPulih(sampai))}</span><strong>${t === 'habis' ? 'habis' : tulisPersen(p)}</strong></p>
    <div class="pk-batang" role="progressbar" aria-label="${esc(nama)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" aria-valuetext="${esc(ket)}"><i style="width:${p > 0 ? Math.max(1.5, p).toFixed(1) : 0}%"></i></div><small>${esc(ket)}</small></div>`;
}
const tanggal = s => new Date(s + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long' }), koma = (x, n) => Number(x || 0).toLocaleString('id-ID', { minimumFractionDigits: n, maximumFractionDigits: n });
/** Masa uji Claude: harga dan kecepatannya di samping Gemini, sampai kuncinya berakhir. */
export function isiUji(u) {
  if (!u) return ''; const c = u.claude, g = u.gemini, k = u.model && u.model.length ? u.model : [{ nama: 'Claude', ...c }], b = (nama, f, x) => `<tr><th scope="row">${nama}</th>${k.map(m => `<td>${f(m)}</td>`).join('')}<td>${x}</td></tr>`, detik = x => x ? koma(x, 1) + ' dtk' : '–';
  return `<details open><summary>Masa uji Claude, sampai ${esc(tanggal(u.sampai))}</summary>${c.n + g.n + c.gagal ? `<table class="pk-uji"><thead><tr><td></td>${k.map(m => `<th scope="col">${esc(m.nama.replace(/^Claude (?=\S)/, '').replace(/ [\d.]+$/, ''))}</th>`).join('')}<th scope="col">Gemini</th></tr></thead><tbody>
    ${b('Jawaban', m => angka(m.n), angka(g.n))}${b('Lama', m => detik(m.detik), detik(g.detik))}${b('Gagal', m => angka(m.gagal), '–')}${b('Tiap jawaban', m => m.n ? '$' + koma(m.usd / m.n, m.usd / m.n < .001 ? 4 : 3) : '–', 'gratis')}${b('Seluruhnya', m => dolar(m.usd), 'gratis')}</tbody></table>
    ${c.n && u.hari ? `<p class="pk-ket">Dipakai di ${angka(u.hari)} hari. Kalau setiap hari seperti itu: kira-kira ${dolar(c.usd / u.hari * 30)} sebulan.</p>` : ''}` : '<p class="pk-ket">Belum ada jawaban yang tercatat.</p>'}</details>`;
}
export function isiPakai(m) {
  if (!m) return '<p class="pk-ket">Server Drive-nya belum versi terbaru, jadi pemakaiannya belum bisa dibaca.</p>';
  const c = m.claude, g = m.gemini || [], utama = g.filter(x => !x.cadangan), jumlah = (a, k) => a.reduce((s, x) => s + x[k], 0), terpakai = x => x.habis ? x.batas : Math.min(x.n, x.batas);
  const out = [c ? baris('Claude · per bulan', `${dolar(c.usd)} dari ${dolar(c.batas)} · ${angka(c.n)} jawaban`, c.habis ? 100 : persen(c.usd, c.batas), c.sampai) : '<p class="pk-ket">Claude belum dipasang di server.</p>'];
  if (utama.length) { const n = utama.reduce((s, x) => s + terpakai(x), 0), b = jumlah(utama, 'batas'); out.push(baris('Gemini · per hari', `${angka(n)} dari ${angka(b)} permintaan · ${utama.length} model gratis`, persen(n, b), m.geminiSampai)); }
  if (m.pesan) out.push(baris('Pesan · per hari', `${angka(m.pesan.n)} dari ${angka(m.pesan.batas)} pesan, semua model`, persen(m.pesan.n, m.pesan.batas), m.pesan.sampai));
  if (g.length) out.push(`<details><summary>Gemini, tiap model</summary>${g.map(x => baris(x.nama + (x.cadangan ? ' · cadangan' : ''), `${angka(x.n)} dari ${angka(x.batas)}`, persen(terpakai(x), x.batas), m.geminiSampai, true)).join('')}</details>`);
  out.push(isiUji(m.uji));
  if (m.akhir && m.akhir.length) out.push(`<details open><summary>Jawaban terakhir</summary><ul class="pk-akhir">${m.akhir.map(a => {
    const d = new Date(a.at), hariIni = d.toDateString() === new Date().toDateString();
    return `<li><b>${esc(a.nama)}</b><span>${esc(hariIni ? jam(d) : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + ' ' + jam(d))} · ${esc(a.tempat)}</span><span>${a.masuk ? `↑${angka(a.masuk)} ↓${angka(a.keluar)} token` : `${angka(a.total)} token`}${a.usd > 0 ? ' · $' + Number(a.usd).toLocaleString('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : ''}</span></li>`; }).join('')}</ul></details>`);
  out.push('<p class="pk-ket">Dihitung aplikasi ini. Batas Gemini mengikuti tingkat gratisnya dan bisa diubah Google.</p>');
  return out.join('');
}
/** Isi sebuah wadah dengan pemakaian terbaru. */
export async function muatPakai(wadah) {
  wadah.innerHTML = '<p class="pk-ket">Membuka…</p>';
  const v = await apiNgobrol('ngobrol.versi', { rinci: true });
  if (wadah.isConnected) wadah.innerHTML = v && v.ok ? isiPakai(v.meter) : `<p class="pk-ket">Belum bisa dibaca: ${esc((v && v.error) || 'server tidak menjawab')}</p>`;
}
