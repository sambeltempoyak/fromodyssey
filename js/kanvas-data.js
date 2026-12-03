// Kanvas artifak: logika murni (tanpa DOM, tanpa import) supaya bisa diuji di Node.
// Data aslinya ada di Drive (99 Sistem/artifak.json), BUKAN di repo publik: judul artifak memuat nama orang.

export const TYPES = {
  docs: { label: 'Dokumen', icon: '📄' },
  design: { label: 'Desain', icon: '🎨' },
  slides: { label: 'Slides', icon: '📽️' },
  sheet: { label: 'Tabel', icon: '🧮' },
  page: { label: 'Halaman', icon: '🧭' },
  other: { label: 'Lainnya', icon: '✨' },
};
export const COLORS = ['toska', 'lumut', 'oker', 'rafflesia', 'tanah', 'zaitun', 'kolam', 'batu'];
export const LOOSE = { id: 'lepas', name: 'Belum ditata', emoji: '🍃', color: 'batu', blurb: 'artifak yang foldernya hilang' };

const str = v => (v == null ? '' : String(v)).trim();

export function slugify(s) {
  return str(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'folder';
}

/** Bersihkan data dari Drive: isian aneh tidak boleh membuat halaman jatuh. */
export function normalize(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const zones = (Array.isArray(r.zones) ? r.zones : []).filter(z => z && str(z.id))
    .map(z => ({ id: str(z.id), name: str(z.name) || str(z.id), hint: str(z.hint) }));
  if (!zones.length) zones.push({ id: 'meja', name: 'Meja coret-coret', hint: '' });
  const zoneIds = new Set(zones.map(z => z.id));
  const seenF = new Set();
  const folders = (Array.isArray(r.folders) ? r.folders : []).filter(f => f && str(f.id) && !seenF.has(str(f.id)) && seenF.add(str(f.id)))
    .map(f => ({
      id: str(f.id), zone: zoneIds.has(str(f.zone)) ? str(f.zone) : zones[zones.length - 1].id,
      name: str(f.name) || str(f.id), emoji: str(f.emoji) || '📁',
      color: COLORS.includes(str(f.color)) ? str(f.color) : 'toska', blurb: str(f.blurb),
    }));
  const folderIds = new Set(folders.map(f => f.id));
  const seenI = new Set();
  const items = (Array.isArray(r.items) ? r.items : []).filter(i => i && str(i.id) && str(i.title) && !seenI.has(str(i.id)) && seenI.add(str(i.id)))
    .map(i => ({
      id: str(i.id), title: str(i.title), type: TYPES[str(i.type)] ? str(i.type) : 'other',
      url: /^https:\/\//.test(str(i.url)) ? str(i.url) : '', updated: str(i.updated).slice(0, 10),
      folder: str(i.folder), note: str(i.note),
    }));
  // artifak tanpa folder yang dikenal masuk "Belum ditata" (dibuat hanya kalau perlu)
  if (items.some(i => !folderIds.has(i.folder))) {
    if (!folderIds.has(LOOSE.id)) folders.push({ ...LOOSE, zone: zones[zones.length - 1].id });
    items.forEach(i => { if (!folderIds.has(i.folder)) i.folder = LOOSE.id; });
  }
  return { version: 1, updated: str(r.updated), source: str(r.source), zones, folders, items };
}

export function filterItems(items, { q = '', type = 'all' } = {}) {
  const words = str(q).toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(i => (type === 'all' || i.type === type) && words.every(w => (i.title + ' ' + i.note).toLowerCase().includes(w)));
}

const byDate = (a, b) => (b.updated || '').localeCompare(a.updated || '') || a.title.localeCompare(b.title, 'id');

/** Zona → folder → artifak, sesudah disaring. Saat menyaring, folder kosong disembunyikan. */
export function groupBoard(db, filters = {}) {
  const shown = filterItems(db.items, filters);
  const filtering = !!(str(filters.q) || (filters.type && filters.type !== 'all'));
  return db.zones.map(z => {
    const folders = db.folders.filter(f => f.zone === z.id).map(f => ({ ...f, items: shown.filter(i => i.folder === f.id).sort(byDate), total: db.items.filter(i => i.folder === f.id).length }))
      .filter(f => !filtering || f.items.length);
    return { ...z, folders, count: folders.reduce((n, f) => n + f.items.length, 0) };
  }).filter(z => !filtering || z.count);
}

export function countByType(items) {
  const out = {};
  items.forEach(i => { out[i.type] = (out[i.type] || 0) + 1; });
  return out;
}

export function moveItem(db, itemId, folderId) {
  if (!db.folders.some(f => f.id === folderId)) return db;
  return { ...db, items: db.items.map(i => (i.id === itemId ? { ...i, folder: folderId } : i)) };
}

export function addFolder(db, { name, emoji, zone, blurb = '' }) {
  const nm = str(name);
  if (!nm) throw new Error('Nama folder masih kosong');
  const base = slugify(nm); let id = base, n = 2;
  while (db.folders.some(f => f.id === id)) id = `${base}-${n++}`;
  const used = new Set(db.folders.map(f => f.color));
  const color = COLORS.find(c => !used.has(c)) || COLORS[db.folders.length % COLORS.length];
  const z = db.zones.some(x => x.id === zone) ? zone : db.zones[0].id;
  return { db: { ...db, folders: [...db.folders, { id, zone: z, name: nm, emoji: str(emoji) || '📁', color, blurb: str(blurb) }] }, id };
}

export function editFolder(db, id, patch) {
  return { ...db, folders: db.folders.map(f => (f.id === id ? {
    ...f,
    name: str(patch.name) || f.name,
    emoji: str(patch.emoji) || f.emoji,
    blurb: patch.blurb == null ? f.blurb : str(patch.blurb),
    zone: db.zones.some(z => z.id === patch.zone) ? patch.zone : f.zone,
  } : f)) };
}

/** Hanya folder kosong yang boleh dihapus; artifak tidak pernah ikut terhapus. */
export function removeFolder(db, id) {
  if (db.items.some(i => i.folder === id)) throw new Error('Folder ini masih berisi artifak. Pindahkan dulu isinya.');
  return { ...db, folders: db.folders.filter(f => f.id !== id) };
}
