// node tests/contrast.mjs : WCAG contrast of the main text/background pairs in both themes (needs ≥ 4.5)
const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const lum = c => { const [r, g, b] = hex(c).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const T = {
  light: { page: '#F2EEE2', card: '#FBF9F2', ink: '#1E2A22', head: '#1A3A2E', muted: '#5B6452', link: '#1D6A63', primary: '#22756E', onPrimary: '#FFFFFF', good: '#3E6A33', goodBg: '#E4EDD9', warn: '#8A5A12', warnBg: '#F5EAD2', bad: '#A8432B', badBg: '#F6E3DB', deep: '#1B2A21', onDeep: '#ECEFE4', onDeepMuted: '#BFCBBE', water: '#DDF0EA', dew: '#EEE6D0', tanah: '#8A6B43' },
  dark: { page: '#101812', card: '#18231C', ink: '#E6EBDD', head: '#EEF2E6', muted: '#A5B19C', link: '#7FD0C3', primary: '#6FC7BA', onPrimary: '#0E1A15', good: '#A6CF92', goodBg: '#1D2E1E', warn: '#E8BE6E', warnBg: '#2E2716', bad: '#F39A80', badBg: '#33201A', deep: '#0B120D', onDeep: '#E6EBDD', onDeepMuted: '#A9B6A5', water: '#16302C', dew: '#252A1D', tanah: '#CBA77B' },
};
const pairs = [['ink', 'page'], ['ink', 'card'], ['muted', 'page'], ['muted', 'card'], ['muted', 'water'], ['muted', 'dew'], ['link', 'page'], ['link', 'card'], ['onPrimary', 'primary'], ['head', 'water'], ['good', 'goodBg'], ['warn', 'warnBg'], ['bad', 'badBg'], ['bad', 'card'], ['onDeep', 'deep'], ['onDeepMuted', 'deep'], ['tanah', 'card'], ['ink', 'dew'], ['ink', 'water'], ['muted', 'water']];
let fail = 0;
for (const [name, t] of Object.entries(T)) {
  console.log(`\n${name}`);
  for (const [f, b] of pairs) { const r = cr(t[f], t[b]); if (r < 4.5) fail++; console.log(`${r < 4.5 ? 'FAIL' : ' ok '} ${r.toFixed(2).padStart(5)}  ${f} on ${b}`); }
}
// fixed colours: white on the active nav (#22756E) and on the dark toska bits, both themes
for (const [f, b] of [['#FFFFFF', '#22756E'], ['#FFFFFF', '#17524E'], ['#ECEFE4', '#17403B'], ['#1B2A21', '#EEE6D0']]) { const r = cr(f, b); if (r < 4.5) fail++; console.log(`${r < 4.5 ? 'FAIL' : ' ok '} ${r.toFixed(2).padStart(5)}  ${f} on ${b}`); }
// 1.29 (css/bingkai.css): tulisan di atas lempeng tanah dan kartunya, papan kayu, dan tombol tebal (diukur di warna paling dekat dengan tulisannya)
const L = {
  light: { alas: { lempeng: '#FAF4E3', kotak: '#FFFEF8' }, teks: { ink: '#1E2A22', head: '#1A3A2E', muted: '#5B6452', link: '#1D6A63', good: '#3E6A33', warn: '#8A5A12', bad: '#A8432B' }, tombol: [['#1C2F08', '#7DB52E'], ['#FFFFFF', '#267F76']] },
  dark: { alas: { lempeng: '#17221B', kotak: '#1D2A21' }, teks: { ink: '#E6EBDD', head: '#EEF2E6', muted: '#A5B19C', link: '#7FD0C3', good: '#A6CF92', warn: '#E8BE6E', bad: '#F39A80' }, tombol: [['#0F1B04', '#5F9326'], ['#0E1A15', '#58B1A4']] },
};
const uji = (f, b, nama) => { const r = cr(f, b); if (r < 4.5) fail++; console.log(`${r < 4.5 ? 'FAIL' : ' ok '} ${r.toFixed(2).padStart(5)}  ${nama}`); };
for (const [name, t] of Object.entries(L)) {
  for (const [a, w] of Object.entries(t.alas)) for (const [f, c] of Object.entries(t.teks)) uji(c, w, `${name} ${f} di atas ${a}`);
  for (const [f, b] of t.tombol) uji(f, b, `${name} tombol ${f} di atas ${b}`);
}
// papan kayu, tombol emas, kertas krem: warnanya sama di kedua tema
for (const [f, b, n] of [['#3A2109', '#C18A4A', 'nama di papan'], ['#4E2E0D', '#D09A5A', 'baris kedua di papan'], ['#FFF9E8', '#0F4744', 'nama di tombol pulau'], ['#3A2109', '#FFC93C', 'tombol pulau yang dibidik boneka'], ['#3A2109', '#F2AE2E', 'tombol emas'], ['#3A4A3C', '#FFF9E8', 'isi level'], ['#FFF3D0', '#3A2109', 'hitungan di papan pulau'], ['#F4FFDD', '#35590F', 'pulau tuntas']]) uji(f, b, n);
// ruang Koleksi (css/koleksi.css): kedua judulnya, penunjuk jalannya, dan kartunya. Warna papannya diukur dari tangkap layar, di titik yang paling dekat dengan tulisannya
for (const [f, b, n] of [['#2C1804', '#B27E32', 'Akuarium di papan, siang'], ['#FFEFCB', '#76572B', 'Akuarium di papan, malam'], ['#2C1804', '#F3E2B8', 'Ruang bibit di papannya'], ['#FFFDEE', '#3F6A1E', 'hitungan buah'], ['#FFF9E8', '#35591B', 'rak ke berapa'], ['#FFF9E8', '#0F4744', 'nama wilayah'], ['#FFF9E8', '#164A42', 'kepala halamannya'],
  ['#17312E', '#FFF9E8', 'cerita di kartu'], ['#41574F', '#FFF9E8', 'nama latin dan sumbernya'], ['#4A5A50', '#FFF9E8', 'kredit foto'], ['#0B5A56', '#FFF9E8', 'tautan di kartu'], ['#3A2F12', '#E6E1C6', 'cap status'], ['#33200A', '#EADFBE', 'tombol Tutup'], ['#33200A', '#F1DFB4', 'papan nama di pot']]) uji(f, b, 'koleksi: ' + n);
process.exit(fail ? 1 : 0);
