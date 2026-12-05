// games/index.js — registry of Ngunguk & Cegu mini-games. Each game is one file here, exporting
//   { id, judul, ikon, versi, mount(el, api) → { destroy() } }
// api (given by the Ngobrol screen): rig(who) · say(who, text) · stat(who, {kenyang:+5,…}) · emit(event) · save(k, v) · load(k) · close()
// Games never draw their own plushies (use api.rig) and keep progress only through api.save (that is app data, like memory).
// Add a game: write games/<id>.js, import it below, add its row to design/characters/ngunguk-cegu/GAMES.md in Pawon, release + sync.
export const GAMES = [];
