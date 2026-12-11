// Jawaban Claude → langkah checklist Pelacak. Murni (tanpa DOM), diuji di tests/tema.test.mjs.
// Brief "Tindak lanjuti di Claude" meminta Claude menutup jawabannya dengan bagian "Untuk Pelacak fromodyssey":
// satu langkah per baris, diawali "- ". Berta menempel jawaban itu (atau seluruh jawaban) di kartu Pelacak.

/** Ambil langkah dari teks tempelan. Kalau ada judul "Untuk Pelacak", hanya baris sesudahnya yang dibaca. */
export function stepsFromClaude(text, max = 12) {
  let t = String(text || '').replace(/\r/g, '');
  const m = t.match(/untuk pelacak[^\n]*\n([\s\S]*)/i);
  if (m) t = m[1];
  const out = [];
  for (const raw of t.split('\n')) {
    const mm = raw.match(/^\s*(?:[-*•–]|\d+[.)]|\[[ xX]\])\s+(.+)$/);
    if (!mm) {
      if (m && out.length && /^\s*(#|\*\*[^*]+\*\*\s*$)/.test(raw)) break;   // bagian berikutnya dimulai
      continue;
    }
    const s = mm[1].replace(/^\[[ xX]\]\s*/, '').replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1 ($2)').replace(/\s+/g, ' ').trim();
    if (s.length >= 3 && s.length <= 220 && !out.some(o => o.toLowerCase() === s.toLowerCase())) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}
