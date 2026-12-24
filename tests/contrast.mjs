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
// 1.24: tulisan langsung di atas lembar tembus pandang (css/latar.css): adegan hitam atau putih → saringan → lembar, di tiap perhentian saringannya
const LEMBAR = 0.74, campur = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k), heks = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const L = {
  light: { lembar: [242, 238, 226], saring: [[16, 92, 90, .50], [226, 168, 108, .44], [255, 205, 150, .74]], teks: { ink: '#1E2A22', head: '#1A3A2E', muted: '#434B3B', link: '#0F4B46', tanah: '#583F1F', good: '#294C21', warn: '#603B05', bad: '#7A2A17' } },
  dark: { lembar: [16, 24, 18], saring: [[8, 46, 46, .74], [88, 58, 32, .62], [150, 98, 56, .62]], teks: { ink: '#E6EBDD', head: '#EEF2E6', muted: '#A5B19C', link: '#7FD0C3', tanah: '#CBA77B', good: '#A6CF92', warn: '#E8BE6E', bad: '#F39A80' } },
};
for (const [name, t] of Object.entries(L)) for (const [f, w] of Object.entries(t.teks)) { let min = 99; for (const adegan of [0, 255]) for (const [r, g, b, k] of t.saring) min = Math.min(min, cr(w, heks(campur(campur([adegan, adegan, adegan], [r, g, b], k), t.lembar, LEMBAR)))); if (min < 4.5) fail++; console.log(`${min < 4.5 ? 'FAIL' : ' ok '} ${min.toFixed(2).padStart(5)}  ${name} ${f} di atas lembar air terjun`); }
process.exit(fail ? 1 : 0);
