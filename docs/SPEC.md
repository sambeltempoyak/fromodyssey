# fromodyssey — build spec (shared contract for all builders)

App for **Berta** (Alberta), an anthropologist: Research, Knowledge Management & Campaign Manager at Sokola Institute;
BA Anthropology (Universitas Indonesia); Master of Anthropology and Planetary Futures (ANU, 2026); former research
assistant for a University of Amsterdam (UvA) doctoral project on Orang Rimba education. Work with Orang Rimba (Bukit
Duabelas, Jambi), women's waste-management groups (Semarang), women's groups in Kampung Sodan (Sumba). Interests:
indigenous peoples / masyarakat adat, decolonisation, pluriverse & ontology, gender & sexuality, indigenous education,
soundscape / regenerative listening, multimodal & visual ethnography (film, stop-motion, photography), rural–urban.
Indonesian citizen. Goal: funded PhD and research grants (as individual or through Sokola).

The project directory `/home/claude/fromodyssey` is a copy of a working template (an earlier app for someone else,
English UI, job-hunting focus). **Read the template files you own before rewriting them.** Keep what works.

## Global rules
- Static site, no build step, plain ES modules, hash router. Phone (390 px) and laptop (1280-1440 px) get equal care; no sidebar since 1.29, no bottom dock since 1.33.
- **UI language: Indonesian** (santai, hangat, "kamu"; sesekali Inggris untuk istilah akademik; sesekali Jawa ringan
  seperti "monggo", "alon-alon", "ora popo" bila pas). No English UI strings left over. Dates: `id-ID`.
- Storage slug `fromodyssey` (already replaced from `studio`): keys `fromodyssey.v1`, `.theme`, `.drive`, `.analysis`,
  `.reader`, `.pos`, `.mdcache`; events `fromodyssey:saved`, `fromodyssey:stats`.
- **Keep every existing export name and signature** unless this spec says otherwise; other modules import them.
- Only edit the files assigned to you. If you need something from another module, use the contract below and note it
  in your final report. Do not create git commits.
- Nothing personal in the repo: no email addresses, no birth date, no photo of Berta, no Drive folder id, no passcode.
- Pin CDN libraries to exact versions. No new dependencies beyond pdf.js, mammoth (already used) and Google Identity
  Services (`https://accounts.google.com/gsi/client`).
- CSS: use the tokens in `css/theme.css` (owner: shell builder). Each builder may add ONE own stylesheet already
  linked in index.html: `css/radar.css`, `css/learn.css`, `css/read.css`, `css/files.css`, `css/scene.css`.
  Body text contrast ≥ 4.5:1 in both light and night themes. Touch targets ≥ 44 px.
- Verify before finishing: `node --check` on every JS file you touched, JSON parses, your own Node tests pass.
  Report plainly what you could not verify.

## Palette and type (from her favourite photo at Mata Jitu waterfall; jungle, limestone, turquoise pool)
Tokens (light): `--rimba:#1E2A22` (ink) · `--lumut:#46502A` · `--zaitun:#6B6E45` · `--toska:#22756E` (primary, white
text OK) · `--toska-tua:#17524E` · `--kolam:#7FC4B8` · `--buih:#DDF0EA` · `--kapur:#F2EEE2` (page) · `--kartu:#FBF9F2`
· `--batu:#B6B4A1` · `--garis:#DDD8C6` · `--tanah:#8A6B43` · `--oker:#A97C24` · `--rafflesia:#C9563A` (accent/bad)
· `--muted:#5B6452`. Keep the template's generic token names too (`--ink`, `--muted`, `--line`, `--card`, `--paper`,
`--good`, `--warn`, `--bad`, `--indigo`→ toska, `--g-main`, `--r`, `--shadow`, fonts) mapped
onto these so older CSS keeps working. Gradients: see "Templat gradien" below, nothing else. Night theme: deep forest (`#101812` page, `#18231C` card, text `#E6EBDD`,
primary `#6FC7BA`).
Fonts (Google Fonts): headings + reader serif **Newsreader**; interface **Plus Jakarta Sans**; hand-written accents
(animal speech bubbles, margin notes) **Caveat**; mono JetBrains Mono.
Shape: cards 16 px radius, organic feel (soft "leaf" corner `border-radius:18px 18px 18px 6px` allowed on highlights),
thin limestone-terrace divider motif (stacked 1px lines) instead of heavy borders.

### Templat gradien (one gradient template for the whole app — standing rule from Ejak, since 1.39)
Four levels, defined once in `css/theme.css`, all at 135deg with the light from the top left. **The level decides the colour, never the page.**

| Level | Token | Use it for | Text on it |
|---|---|---|---|
| 1 emas | `--g-emas` (#FFE08A, #FFC24A 48%, #F59B3D) | the ONE thing to press first; once per screen or dialog; never decoration | `--emas-teks` |
| 2 toska | `--g-toska` (#0F5A4B, #146B66 50%, #1C7E7B) | where you are and where you can go: menu capsules, open tab, arrows, normal buttons, progress | `--toska-teks` |
| 3 dalam | `--g-dalam` (#0A2E2E, #0F4744 60%, #17605A) | what sits on top of a picture: signs, counters, notes, icon buttons | `--dalam-teks`, accent `--toska-terang` |
| 4 kertas | `--g-kertas` (#FFFEF8, #F5F0DC; night #24332A, #1A261E) | what you read: cards, dialogs, bubbles, quiet buttons | `--kertas-teks`, `--kertas-tautan`, `--kertas-redup` |

- Buttons: `.btn` = toska, `.btn.ghost/.soft/.dew/.danger` = kertas, `.btn.emas` = emas (automatic for the main button of a dialog). Never write a gradient in a page's own CSS or in JavaScript.
- State colours (`--good`, `--warn`, `--bad`) stay flat, for text and small dots only. A chip has one look; its words carry the meaning, not a colour of its own.
- Exempt because they are pictures, not UI: sky, wood, islands, grass, shadows, masks, ruled paper; and the special-day greeting (`css/sapaan.css`), where the colours follow the scene.
- Wooden signs are one painted walnut with cream lettering (`scripts/lukis/kayu.mjs` → `assets/dunia/papan.webp`, `kayu.webp`; `--kayu-teks`).
- Guarded by `tests/templat.test.mjs` (fails on any new UI gradient) and `tests/contrast.mjs` (reads the tokens straight from the CSS).

## Navigation (index.html is already written; ids/data-nav are fixed)
`#/depan` the waterfall (front page and hub; `#/depan/ngobrol` opens it with the chat) · `#/home` Rimba (parked since 1.32: opens the waterfall) · `#/radar[/tab]` Peluang · `#/radar/item/<id>` · `#/learn` Belajar · `#/lesson/<id>` ·
`#/read[/tab]` Baca · `#/files[/sub]` Berkas · `#/settings` Aku & pengaturan.

## State (js/util.js DEFAULT_STATE — owner: shell builder)
Template fields stay. Changes/additions:
```js
profile: { name:'Berta', background:'antropolog; S2 Anthropology and Planetary Futures (ANU); peneliti di Sokola Institute',
  keywords:[...default list below], avoid:[], places:['Australia','Belanda','Indonesia'],
  readingInterests:'indigenous OR "masyarakat adat" OR pluriverse OR decolonial OR soundscape' },
customKeywords: [],      // words SHE adds in the app: {w:'kata', at:'YYYY-MM-DD'}; used by scoring, reading, scout
projects: ['Orang Rimba','Sumba','Semarang'],   // field projects, editable; used to file field data
notes: {},               // reflection answers: 'lessonId:stepIdx' -> {text, at}
readDone: {},            // reading pointers ticked: 'lessonId:stepIdx' -> date
sound: false,            // forest soundscape on the home scene
```
Helper to export from util.js: `allKeywords()` → profile.keywords + customKeywords words (lower-cased, unique).
Default keywords: masyarakat adat, indigenous, adat, dekolonisasi, decolonial, pluriverse, ontologi, gender,
pendidikan adat, indigenous education, soundscape, bunyi, listening, multimodal, etnografi, ethnography,
planetary futures, multispecies, Orang Rimba, Sumba, Indonesia, Southeast Asia, anthropology, antropologi.
When customKeywords change and Drive is connected, drive sync writes them inside `progress.json` (normal sync) AND
to `99 Sistem/kata-kunci.json` `{updated, keywords:[...]}` so the weekly scout can read them (owner: drive builder
exposes `pushKeywords()`; shell calls it after edits).

## Data contracts
### data/opportunities.json (robot) and data/agent-radar.json (scout)
```json
{"updated":"ISO","count":0,"sources":0,"report":[{"name":"","count":0,"ok":true,"error":""}],
 "items":[{"id":"","title":"","link":"","org":"","source":"","type":"phd|grant|fellowship|course",
   "summary":"","published":"YYYY-MM-DD","deadline":"YYYY-MM-DD|null","intl":true,"location":"",
   "first_seen":"YYYY-MM-DD","amount":"", "applicant":"individu|lembaga|keduanya|null",
   "why":"(scout only, satu kalimat)","steps":["(scout only)"],"checked":"YYYY-MM-DD (scout only)"}]}
```
Scout ids are prefixed `scout-`; robot ids `r<hash>`. `intl`: true/false/null. Text fields from the scout are in
Indonesian. `applicant`: who should submit — Berta personally, Sokola as an organisation, or either.
### data/funders.json (evergreen registry, "Kalender musim hibah")
```json
{"updated":"YYYY-MM-DD","funders":[{"id":"","name":"","org":"","type":"phd|grant|fellowship","applicant":"individu|lembaga|keduanya",
  "region":"Indonesia|Australia|Belanda|Global|...","url":"","opens":"teks bebas, mis. 'biasanya Jan–Feb'",
  "closeMonths":[2,7],"amount":"","eligibility":"","why":"kenapa cocok buat Berta","notes":"","verified":"YYYY-MM-DD"}]}
```
### Drive server API v3 (apps-script/Code.gs ↔ js/drive.js) — owner: drive builder
One endpoint, `POST` with a JSON string body and **no custom headers**; always HTTP 200 JSON `{ok:false,error}` on
failure. Auth: every request carries `session` (preferred) or `key` (passcode fallback, only if PASSCODE is set).
- `login {idToken}` → server verifies the Google ID token at `https://oauth2.googleapis.com/tokeninfo?id_token=`,
  checks `aud === CLIENT_ID`, `email_verified`, email ∈ ALLOWED_EMAILS → `{ok, session, email, name, exp}`.
  Session = `base64url(email|exp) + '.' + base64url(HMAC-SHA256(secret))`, valid 30 days; secret auto-generated into
  Script Properties. `ROOT_ID`, `CLIENT_ID` and `ALLOWED_EMAILS` (comma-separated) are read from Script Properties
  (since 17 Dec 2026), so Code.gs holds no secrets and can be pasted whole. `PASSCODE` is fixed to '' (passcode login disabled).
- Since server v6 (`Ingatan.gs`, see `docs/ingatan-ngunguk-cegu.md`): `ingatan.dialog`, `ingatan.simpan`, `rahasia.daftar`, `rahasia.izin`; `put` on
  `99 Sistem/progress.json` rewrites the same file (id kept) after a daily copy to `99 Sistem/cadangan/`.
- `ping` → `{ok, version:6, root, email}`
- `tree {}` → `{ok, folders:[{id,name,parent,path}], files:[{id,name,parent,path,mime,size,updated,url}]}` whole
  root, recursive (cap 5000), `path` relative to root. This is the source of truth for the Berkas page.
- `list {path}` (kept) · `put {path, text|b64, mime}` → `{ok,file}` · `get {id|path, as?:'b64'}` ·
  `del {id|path}` (to bin; never the root or the system folder) · `move {id|from, to}` (`to` = new full path;
  renames too; creates folders) · `mkdir {path}` · `fetch {url}` (advert proxy, 700k chars).
- Big files (recordings): `upStart {path, mime, size}` → `{ok, uploadId}` (server opens a Drive resumable session with
  its own OAuth token and keeps the session URL in CacheService; the token never reaches the browser);
  `upChunk {uploadId, offset, b64, last}` → `{ok, received}` and on the last chunk `{ok, done:true, file}`. Chunks are
  multiples of 256 KB (client uses 4 MB). Client falls back to `put` under 6 MB.
- System folder: `99 Sistem` is created on first call and its **folder id is stored in Script Properties**, so it is
  found by id even if renamed/moved. System files: `progress.json`, `files-index.json`, `kata-kunci.json`,
  `cache-peluang/<id>.md`, `aset/` (optional images, e.g. `mata-jitu.jpg`). `asset {name}` → `{ok,b64,mime}` from `aset/`
  or the root.
- `js/config.js` (already written) exports `CFG = { GOOGLE_CLIENT_ID, DRIVE_URL }`. If `CFG.DRIVE_URL` is set the app
  needs no manual URL entry: "Masuk dengan Google" is enough. A manual URL/passcode field stays as fallback, and the
  old connect link `#/connect/<code>` keeps working.

### Folder map (js/folders.js — owner: drive builder). Indonesian names, two-digit prefixes.
```
00 Kotak Masuk/
01 Peluang/Lamaran/
02 Dokumen Pribadi/{CV & Surat, Ijazah & Transkrip, Proposal & Draf, Rekomendasi, Lainnya}/
03 Data Lapangan/<Proyek>/{Catatan Lapangan, Rekaman, Transkrip, Foto & Video, Dokumen}/
04 Bacaan/<Topik>/
05 Tulisan Sendiri/
99 Sistem/
```
The file index is keyed by **Drive file id**, not path. She may move/rename anything in Drive itself; the app's
"Sinkronkan dengan Drive" (and an automatic check on opening Berkas) calls `tree`, reconciles by id (updates paths,
drops deleted, adopts unknown files by classifying them from name/mime), and never breaks. Paths in the index are
display-only.

### Home scene (js/scene.js + css/scene.css — owner: lead; shell builder only calls it)
**Parked since 1.32** (Ejak: "remove it for now, we'll get back to it later"): `#/home` opens the waterfall and nothing links to this page. The code, the painting and the
plushies' house (`js/rumah.js`) stay in the repo; how to bring it back is written in `js/ruang.js`. What follows describes the page as it was.

Since v1.5 (3 Dec 2026) the home is an **entry page**: the painting almost full screen, no hotspots, bubbles or speech.
```js
import { mountScene } from './scene.js';
const scene = mountScene(containerEl);   // returns { destroy() }; ctx argument is ignored now
```
- Two modes: `cat` (Ejak's watercolour, `assets/rimba.webp`, default on every visit) and `geo` (`js/rimba-geo.js`, animals react to taps; ↻ pokes them all).
- It provides `.rimba-panggung` and announces it with `window` event `fromodyssey:panggung` `{detail:{el}}` (null on destroy); mode changes fire
  `fromodyssey:panggung-ganti` `{detail:{mode, refresh}}`. `js/asisten.js` docks Ngunguk / Cegu there (they rise out of the painting) and they greet Berta from there right away.
- Below it (`#home-isi`) the shell renders two cards: Ngobrol and the next lesson. Since 1.23 the work dashboard that used to sit here is its own page, `#/kerja` (`js/kerja.js`).

### Three islands and the frame (js/ruang.js, js/bingkai.js — since 1.33; replaces the two docks of 1.29)
The app is three islands in a row, left to right: **Belajar** (`learn`), **Mata Jitu** (the waterfall, `depan`), **Kerja** (`kerja`, the camp). `PULAU3` in `js/ruang.js` holds the
order. The same file is the single source for the worlds (**Main** = `learn`, with `home` = Rimba parked since 1.32; **Kerja** = `kerja`, then the rooms `radar`, `peta`, `read`,
`files`), room names, and which addresses live inside another room (`kanvas` in `files`, `lesson` in `learn`, …). **Aku** (`settings`) sits behind the gear. The fruit game and
Ngobrol live on the waterfall; the full Ngobrol room `#/ngobrol` (Buku Kenangan, Rahasia) is opened from the chat's book button.
- No bottom dock (Ejak: "dont use any button on the bottom"). Top left: two island buttons (`nav.hud-pulau` in index.html holds three links `a[data-pulau]`, two are shown).
  `jalanKeluar(hash, terakhir)` decides which: on Belajar = Mata Jitu + Kerja; on Kerja = Belajar + Mata Jitu; in a Kerja room = Mata Jitu + Kerja; inside Belajar (notebook,
  themes) = Belajar + Mata Jitu; on Aku and anything else = Mata Jitu + the world opened last. Top right: level (`#hudStats`, opens Peta) and gear. All hidden in a lesson.
- The rooms of Kerja are opened from the camp picture (click a place, or drop a plushie on it), never from a menu bar. Never list play and work side by side.
- `app.dataset.rupa` says which kind of page is open: `depan` (waterfall), `dunia` (island map, camp), `rimba`, `pelajaran`, `ruang` (everything else).
- A room (`ruang`) is one slab of ground: grass lip on top, soil strata below, wooden name sign (`js/tempat.js`), content on cream paper. Buttons, tabs and cards take their shape from
  `css/bingkai.css`, which loads after every page's own css. New pages should need no new button styles.
- A held plushie can be dropped on an island button (they jump there), on a lesson stone (its card opens; event `fromodyssey:batu`) and on the camp's places (`tautan()` in js/pindah.js).
- Old addresses never go away; `#/kanvas`, `#/ngobrol`, `#/radar/ringkas`, `#/radar/cari` open as before.
- Adding a room: one entry in `SISI`/`NAMA`, a place on the camp picture (`LETAK` in js/kerja.js, `POS` in js/dunia-data.js) or a link from an existing room, one `case` in
  js/app.js, optionally a sign in `PAPAN` (js/tempat.js). `tests/pindah.test.mjs` fails if `js/ruang.js` and index.html disagree.

### The waterfall hub (js/depan.js, js/obrol.js, js/obrol-bot.js, js/mata-jitu/ulah.js — since 1.32)
The front page is the centre of the app. Ejak's rule for it: streamlined, but still a game.
- One tap on a plushie: it jumps and exclaims. Double tap (380 ms): both gather on the raft and ask; the menu opens. Drag: it follows the finger; a fast release throws it, it bounces
  inside the screen box (`ulah.kotak`; the floor is the top edge of the hint at the bottom, so they never fall out) and hops home. Keyboard and screen readers: Enter on either opens the menu, Esc closes.
- The menu is four gradient capsules, `( symbol text )`, circling the pair on a rounded path (one turn in 46 s, paused under the pointer or keyboard focus, still with reduced motion):
  **Main** (fruit catching, starts at once), **Belajar**, **Kerja**, **Ngobrol**. Source: `KAPSUL` in js/depan.js; colours from the gradient template (toska); symbols rendered by `scripts/dunia/ikon.py`.
  Without WebGL: three capsules (no Main) circle the middle of the still picture. Nothing else on the page is a button except the gear.
- **Ngobrol** is a chat floating over the waterfall (`js/obrol.js`): hers on the right, theirs on the left above their heads, scrollable, with a close button; the camera lowers so the
  raft sits just above the text box. Who answers is a choice in one menu, top left (`js/pilih-model.js`, since 1.46): **Automatic** (default: Bot for light messages, then Claude, then Gemini), one Claude model, one Gemini model, or **Bot** (`js/obrol-bot.js`: memorised lines from `lines.js` chosen by keyword, plus past AI answers and memories matched by `js/hafalan.js`, no AI, nothing sent; what she writes to it is
  never sent anywhere and is kept out of Gemini's context by `tandaiLokal()`), **Gemini** (the same server path as `#/ngobrol`, with the lock for secret messages), **Claude** (since 1.45,
  `apps-script/Claude.gs`: first choice when the server has a key; monthly spend cap, then the server itself falls back to Gemini and says so in `bukanClaude`; shown as "nanti" when `ngobrol.versi` reports no Claude). History is shared with `#/ngobrol` (key `fromodyssey.ngobrol`, shape untouched). New keys: `fromodyssey.obrol` (engine), `fromodyssey.lokal`.
- The sky painting (`js/mata-jitu/seni.js`) answers touch: `sentuh(x, y, kuat)` releases a ripple ring; the gold streak replaces the colour under it (never adds), so it cannot burn white.
- Game rules stay as before: no lives, clock, score, record or streak; leaving costs nothing; sound only after she chooses it.

### Collection and the fish game (js/koleksi.js, js/ruang-koleksi.js, js/rak-koleksi.js, js/kartu-koleksi.js, js/mata-jitu/tangkap-ikan.js, js/mata-jitu/baru.js — since 1.34)
- **Two steps since 1.44** (Ejak, 26 Dec). A finished lesson (built-in or theme) *releases* one new fish and one new fruit into the two games; they join the collection only when Berta *catches* them there.
  The first three of each are a gift, so both games work before lesson one, and the first new ones come from lesson four. Nothing expires, and several finished lessons mean several waiting.
- What she owns is `koleksi` in her progress: `{ ikan: { id: ms }, buah: { id: ms } }`, 0 = already hers before 1.44. It is written just before something changes: `tetapkan()` before a lesson is marked done
  (js/learn.js), `dapat()` at a catch (js/depan.js). While it does not exist the old rule counts (as many as finished lessons), so nobody loses anything. Two devices: union (`gabung()`, from js/sync-merge.js).
  An id that is hers never leaves the list. `js/koleksi.js` never touches `lessons`.
- The new one in the games (`js/mata-jitu/baru.js`): one at a time, in list order, 5% of all appearances (`PELUANG`), rising slowly after 20 others went by (`SABAR`), with bright turning rays behind it. In the fish game the
  water glows first, and what glows may always be caught, whatever the reference picture says. A miss costs nothing: the fruit flies back to its vine, the fish comes again. The newest catch keeps a soft halo in the
  games, in Ruang and in Rak until the next one. This light means "new" or "newest" and is never decoration. Pages without a canvas use it as a picture (`assets/koleksi/sinar.webp`, `pendar.webp`, `scripts/lukis/sinar.mjs`).
- Every locked spot says what opens it, in the same words in both views (`ajakBuka()`): "Petik buahnya", "Tangkap ikannya" (toska, opens the game) or "Selesaikan n pelajaran lagi" (plain text, opens Belajar). Its name stays a
  surprise until it is caught. The same news is on the "Pelajaran selesai" card and, as a glow, on the Main capsule; no dots, counters or reminders anywhere else.
- `#/depan/buah` and `#/depan/ikan` open a game directly. `#/depan/coba-buah` and `#/depan/coba-ikan` are for trying: new ones come often and nothing is saved.
- `js/koleksi-data.js` is generated (`scripts/koleksi/`): 50 fish and 50 fruits, plain and common first, rare and beautiful last. `endemik: true` only if the species lives in the
  wild in Indonesia alone; other natives are badged "Asli Nusantara" and sit in the early slots. IUCN status only when checked. Photos: reusable licence without ND, credit on every card. Ids never change.
- Main asks a second question (`MAINAN` in js/depan.js): fruit, fish, or back. Both games use what she owns, plus the one new arrival.
- Tangkap Ikan: one reference picture, many fish leaping from the pools; ten caught fill the bucket. No fish is in the air for less than 1.5 s; reduced motion makes the leaps low and slow.
- `#/koleksi` is reached by a jump like an island (`LOMPAT` in js/ruang.js) but is not one of the three islands; the plushies stand on the plank between the two rooms (`BERDIRI`, `T.yDek`).
- Two views since 1.43, switched next to the title and remembered on the device (`fromodyssey.koleksi`: `ruang` or `rak`, not synced). **Ruang** is the room below. **Rak** is a wooden shelf that scrolls
  down: fruit n in its pot, then fish n in a picture frame, in the order of the lessons. Always an odd number per board (3, 5, 7: `kolom()`), so pots and frames alternate both ways. Every ten lessons
  start with a sign, and the plushies stand there. What is still locked shows only to the end of the current ten: a sprouting pot, an empty frame, and what opens it. No canvas and no clock: plain lazy
  `<img>`, one small picture per species (`assets/koleksi/rak/`) drawn by `scripts/lukis/rak.mjs` from the same pots, leaves, fruit and fish as the room, so both views stay one place. The board is one
  picture repeated per row, so the row height must be whole pixels. The look rules below hold for the shelf too.
- Since 1.37 the room is one scene on one WebGL canvas (`js/kaca/`): greenhouse on top (`rumah.js`), plank, aquarium below (`air.js`), drawn by `lukis.js`, which knows nothing about the
  collection. Each half scrolls sideways on its own. What scrolls is an empty native scroller above the canvas (`.kl-gulir`), so touch, wheel, keyboard and screen readers work as usual; the
  canvas only reads its position. The page itself never scrolls sideways.
- **How the room must look** (Ejak, 24 Dec, since 1.41; his reference is the greenhouse in Plants vs. Zombies: calm, and the plants come first). What Berta looks at, the fruit and the fish, is the
  brightest and most colourful thing on screen. Everything behind it is darker, paler and softer, and the further away the more so. One light, from the top left. Plain wood with long quiet grain; no
  spots, no glare, no caustics on anything but the sand. One family of pots. Tall plants and stones stand behind the front half of the fish; only low things (`RENDAH`) may stand in front. Names are
  plain cream text on the edge of the bench; only what can be pressed has a box, in toska. Titles stay readable because the wall behind them is dark (measured pairs in tests/contrast.mjs).
- Nothing in the room is a photo or a render any more: walls, light, water and sand are computed on the graphics chip (`BIDANG` in js/kaca/lukis.js), bench, pots, leaves, stones and wood are drawn from code
  (`scripts/lukis/koleksi.mjs`), and fish and fruit are painted versions of their photos (`scripts/koleksi/lukis.py`). The untouched photo is on the card, and the credit line says so.
- The tank grows with the collection and runs west to east through six waters (`WILAYAH`). Fish are never crowded and never leave the water; tests/koleksi.test.mjs guards both at six screen sizes.
- Budget: load a picture only when it is less than .6 screen away, drop it 4 s after it is needed no more (`Gudang` in js/ruang-koleksi.js); about 30 frames a second, full rate only while
  scrolling, none while a card is open, the tab is hidden, or after five idle minutes. A frame is never skipped while something still has to be drawn (`perlu`), however slow the device is.
  Every picture is shrunk to the size it is shown at before it goes to the graphics chip, in strips, on a plain 2D canvas. Names are drawn at the density of the canvas, so they stay sharp on a slow phone.
  The waterfall behind every inner page gives its drawing buffers back once it is fully covered (`latar.istirahat()`), and since 1.41 its large textures too (`lepas()`, 1.5 s later on a phone, 6 s on a
  laptop). `pulih()` puts them back when the way home is pressed; nothing is drawn until they are all there. The list must match `Dunia.muat()`: tests/latar.test.mjs guards it.
- Lost graphics memory (Android takes it back while the app is in the background, since 1.42): js/jaga.js notices a dead canvas, a screen that no longer paints or a waterfall that stands still, shows the
  loading screen and reloads the same page. It waits while something could be lost (`tunda()`, `RINGAN`) and stops after two reloads in three minutes.
- Reduced motion or data saver: a still picture, redrawn only when scrolled. No WebGL: the shelf, without the switch and without changing her
  remembered choice (`tanpaKaca()`). A canvas that is thrown away must leave the page in the same step, or js/jaga.js takes it for a dead one.
- A picture that cannot be loaded (no internet) is never a broken icon: on the shelf its place stays empty until the connection is back, on a card the frame says so in one sentence.
- **Two cards for every species**, the same from both views (Ejak, 25 Dec, since 1.43; `js/kartu-koleksi.js`): fruit and its plant (the tab says what it really is: Pohonnya, Rumpunnya, Semaknya, Palemnya,
  Tanamannya), fish and its home water. Phone: next to each other, swiped; laptop: both at once. Every card carries a photo, one paragraph, its source, **one paper** and the photo credit.
- What the cards may say: only what the linked source says, and where little is known the text says so; communities are named as the source names them. If the photo shows another water or a relative, the
  text or the caption says so. The paper is the one closest to that card, and among equally close ones the most cited; the sentence about it follows its abstract; if it is about a relative or the genus,
  the sentence says that. Title, authors and citation count come from Crossref, with the month they were read (`KUTIPAN`). First cards: `scripts/koleksi/cerita.py`; second cards and all papers:
  `scripts/koleksi/kartu.py`; both files load with the first card. Photos (`assets/koleksi/pohon/`, `habitat/`) are only cropped and made smaller, reusable licence without ND, no faces.
- "✦ Buka di Claude" (`askSpecies()`) opens a new chat in her own Claude in one tap and always copies the text as well,
  because prefilling through the address is not something Claude documents. `#/koleksi/ikan/<id>` and `#/koleksi/buah/<id>` open one card, and only if it is unlocked.

### Living on the islands (js/hinggap.js, js/pintu.js, js/asisten.js — since 1.33)
On Belajar and Kerja the plushies do not stand in the corners of the screen: they live on the island. In rooms, lessons and Aku they still stand in the bottom corners.
- A page with an island announces where they stand: `hinggap({ ngunguk: {x, y}, cegu: {x, y}, lebar, kunci }, { cara })`, in document px (`js/hinggap.js`, pure, no page or plushie
  inside it). `js/asisten.js` moves them (`body.hinggap`, CSS variables `--hg-*` in css/asisten.css). `cara`: `diam` (placed), `geser` (only the layout moved), `lompat` (another
  stone on the same island), `terbang` (another island). `hinggap(null)` sends them back to the corners.
- Belajar: behind the chosen stone, Ngunguk left and Cegu right, never covering a stone (`diBelakangBatu`, guarded by tests/hinggap.test.mjs). The island in the middle of the screen
  is theirs: on a laptop the arrows, wheel, drag and dots change it, on a phone scrolling does. Kerja: on the camp lawn (`BERDIRI` in js/kerja.js). Their width follows the island's
  width (`LEBAR`); Ngunguk stays .68 of Cegu.
- Jumping between the three islands (`js/pintu.js`): `bukakan(ke)` plays a short prelude on the waterfall (Belajar: Ngunguk hops about happily; Kerja: Cegu calmly puts him down),
  then the address changes and `lompati(dari, ke)` slides the world sideways while both fly across and land on their spots. The sky painting stands still; the waterfall slides
  with a feathered edge. Arriving at the waterfall they leave through the top and splash into the pool from the side they came from (`ulah.datang(dari)`). With reduced motion or
  "Langsung" the page is simply there. Every other move (rooms, lessons, Aku) is still carried by `js/pindah.js`; there the plushie that does not carry flies to its new spot.
- Three tempos of a click (`ketuk()` in js/asisten.js; in lessons and Rimba a click keeps its single old meaning): one calm click = the usual suggestion; two quick ones (400 ms) =
  a line of their own, without buttons; three or more = expressions and a giggle (`TINGKAH`, `GELI`).
- Thrown plushies bounce inside the screen (floor = its bottom edge) and hop back to the island after 2.6 s, or at once when the map scrolls or the island changes.
- Stumbling (js/sandung.js) starts from their spots on the island and ends there; a fall ends on the bottom edge of the screen.

### Islands and camp (js/pulau.js, js/kerja.js, js/hidup.js, js/langit.js — since 1.29)
- `#/learn` is an archipelago: one island per unit (`PULAU` in js/dunia-data.js; Claude themes use the island `tema`), one stepping stone per lesson along the island's path
  (`JEJAK`), state from `S().lessons` only. Laptop scrolls sideways (wheel, arrows, drag, dots), phone scrolls down. Nothing new is stored: the map is a view of her progress.
- `#/learn/buku` (notebook) and `#/learn/tema` (themes) are their own pages, reached from the buttons on the map's left edge.
- `#/kerja` is the camp: board = Peluang, map table = Peta, hammock = Baca, chest = Berkas, positions in `POS`. Next steps, best matches and today's reading stand beside it.
- Pictures are ray-traced once (`scripts/dunia/`) and come with a data map (`*-d.webp`: sway, water, depth). `js/hidup.js` moves leaves and water with one shared WebGL context;
  without WebGL, with reduced motion, or off screen they are plain images. Canvas size comes from the file's own width, never from `naturalWidth` of the `srcset` image (that number is
  divided by the screen density; it once shrank the phone's islands to 240 px). Three sizes per island: 720 (plain laptops, data saver, 2G), 1200 (phones), 1600 (dense laptops). `js/pulau.js` sets `src` only for
  islands on or near the screen (`data-src`), because `loading="lazy"` fetched all ten at once on phones.
- Fireflies (js/kunang.js, since 1.30): at most six, only on the island nearest the middle of the screen, drawn by the same shader, so trees hide them and leaves near them light up.
  They fade out before the animation rests and never appear with reduced motion.
- Stumbling (js/sandung.js, since 1.31): once in a while Ngunguk slips off the island's edge, Cegu bumps into it, or he catches her. A surprise, never an obstacle: the plushies take no
  taps, a scene starts only while she is idle, and her first touch ends it. Islands share one outline, so `TEBING` (edge points as fractions of the picture) holds for all of them.
- `js/langit.js` paints the sky behind every inner page with the shader of the front page (`js/mata-jitu/seni.js`) at quarter size, 20 fps, and rests while she reads. Since 1.32 each tap or click releases a ripple there too. The 3D waterfall
  itself runs only on the front page.

### Characters (lib/ngunguk-cegu — a COPY)
Size: Ngunguk is .68 of Cegu everywhere (`SIZE` in characters.js). Every plushie is fitted to its own canvas, so the size is the canvas width: `--u` in css/asisten.css, `badan()` in
js/pindah.js. Never draw them at one size side by side.
Canonical source: private repo `sambeltempoyak/pawon`, `public/characters/ngunguk-cegu/` (pipeline `design/models/ngunguk-cegu/PROCESS.md`).
Never edit the copy here; refresh it with `node tools/characters/release.mjs --sync <fromodyssey>/lib/ngunguk-cegu` from Pawon.

### Claude bridge (lib/claude-bridge + js/claude.js — added 11 Dec 2026, v1.9)
Right-click (laptop) / long-press (phone) anywhere in `#app`, the reader overlay or a modal → menu "Bawa ke Claude"; explicit
buttons only on the opportunity detail (`#dClaude`), the tracker card (`#tClaude`) and Belajar (`#temaMinta`).
- `lib/claude-bridge/` is a **shared, app-agnostic library** (canonical here; README there). Don't add fromodyssey specifics to it.
- `js/claude.js` (adapter, lazy-loaded at idle from app.js and on demand by radar.js / learn.js): providers per part of the app
  (`[data-claude-opp]`, `.opp`, `[data-claude-track]`, `.tcard`, `.lesson`, `.node a`, `.trail-unit[data-unit]`, Kanvas tiles and
  folders, `.reader-ov`, `.filecard`, `.paper`), opportunity follow-up tasks, theme requests. Exports `mountClaude`,
  `followUpOpportunity(oppId, trackedId?)`, `requestTheme(seed?)`, `discussUnit(unitId)`, `renderClaudeCard(el)`.
- New exports elsewhere: `radar.oppById(id)`, `reader.readerDoc()`, `kanvas.kanvasLookup(kind, id)`.
- Settings per device: localStorage `fromodyssey.claude` `{door:'web'|'desktop', project, menu, tip}` (new key).
- Opportunity follow-up brief ends with a "Untuk Pelacak fromodyssey" list; the tracker card parses it (`js/claude-steps.js`).
- Container attributes: `data-claude-opp` on the detail body, `data-claude-track` on the tracker modal, `data-unit` on trail units,
  `data-claude-off` = never intercept. Protocol for the receiving Claude: `docs/claude/README.md`.

### Belajar themes made with Claude (js/tema-format.js, js/tema.js — v1.9)
Format `fromodyssey-tema` v1 = one unit shaped like `UNITS[i]` in lessons.js, plus `format, version, rev, made, by, source`.
Ids: theme `t-…`, lessons `<theme id>-l1…` (frozen once installed). Every string is sanitised (`cleanHtml`: text / inline / block)
because the lesson player renders q, options, why, title and body as HTML. Routes in: paste (Belajar → Tempel), Drive
`99 Sistem/tema/*.json` (scanned when Belajar opens, at most every 2 min; `BACA-AKU.md` written there once), repo `tema/index.json`.
State: `S().tema {id: {tema, src, at}}`, `S().temaHidden {id: rev}` (new keys; synced with progress.json). learn.js uses
`units()` / `allLessons()` from tema.js (Claude themes first, newest first, then `UNITS`). Guide: `docs/claude/tema-belajar.md`.

### Buku Perjalanan (js/perjalanan*.js — v1.10, 11 Dec 2026)
Her Claude knows her journey: the app writes `99 Sistem/perjalanan/BUKU PERJALANAN BERTA (fromodyssey).md` (Drive, via `put`,
so a new file id each time; her Claude finds it by exact title) and reads notes her Claude creates in `99 Sistem/perjalanan/catatan/`.
- `js/perjalanan-format.js` (pure): `journeyMarkdown(data)`, `summaryLines(data)`, `parseNote(text,{name,today})`, `noteFileName`,
  `noteMarkdown`, `bookHash`, `NOTE_SPEC`, `SWITCH_LABELS`, `DEFAULT_SWITCHES` (all on: lamaran, belajar, refleksi, ngobrol, berkas, kanvas).
- `js/perjalanan.js`: `collectSync()` / `collect()` (adds saved/rejected titles, Berkas personal docs, Kanvas cache, Ngobrol memory via
  `memori.daftar`), `writeBook(force)` (hash-skips unchanged content; ordinary saves at most every 3 min; switch changes and new notes force;
  a write requested mid-write runs once more), `scanNotes()`, `pasteNote(text)`, `removeNote(id)`, `briefSection()` (summary in every brief),
  `startPerjalanan()` (idle, from app.js). Page `#/perjalanan` (`js/perjalanan-ui.js`, `css/perjalanan.css`), linked from Aku.
- State (synced): `perjalanan.switches`, `catatanClaude[]`, `jejak[]` (events: claude briefs sent, notes, themes). Per device:
  `fromodyssey.perjalanan` {hash, at, url, readme, seen}. Tracker entries gain `claudeAt`. `util.jejak(kind, text)`.
- One-time Gudang connection: `claude.connectGudang()` + `claude.SETTINGS_LINE`. Protocol: `docs/claude/buku-perjalanan.md`.

## Jokes (js/jokes.js — owner: shell builder). ~45 one-liners, Indonesian, anthropology humour first.
Tone: teman antropolog yang jahil; never mean to communities; political jabs aim at power, policy and absurd
situations, not at ordinary people; no invented quotes from real people. Mix in some of these seeds (rewrite freely):
- "Observasi partisipan hari ini: antre gas tiga jam di Sumba. Temuan sementara: yang langka bukan cuma gasnya, tapi juga kesabaran."
- "Sumur kering lagi. Undangan resmi: nyuci bareng di Waikacura. Dress code: sarung. Bawa sabun dan catatan lapangan."
- "Geertz bilang kebudayaan itu jaring makna. Di republik ini jaringnya dipegang yang itu-itu saja."
- "Makan siang gratis itu contoh sempurna teori pemberian Mauss: tidak ada pemberian yang benar-benar gratis."
- "Kabinetnya gemuk sekali, sampai-sampai Malinowski pun bingung mau mulai observasi dari kementerian yang mana."
- "Kata Presiden semua baik-baik saja. Kata informan di lapangan: 'Baik-baik saja itu di sebelah mana, Kak?'"
- "Thick description: deskripsi tebal. Thin budget: anggaran riset kita."
- "Reviewer 2 adalah bukti bahwa ritual inisiasi masih hidup di masyarakat modern."
- "Emik: 'ini sakral'. Etik: 'ini menarik'. Pemda: 'ini bisa jadi destinasi wisata'."
- "Dekolonisasi dimulai dari daftar pustaka. Lalu dari grup WhatsApp keluarga."
Keep `JOKES`, `jokeOfDay(offset)`, `randomJoke()`.
