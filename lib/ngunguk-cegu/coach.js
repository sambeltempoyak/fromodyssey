// coach.js — the teaching protocol (1.2). Any app (or any future character) can turn its mascot into a lesson companion,
// the way Duolingo's owl or the line figure in Belajar Bahasa Laboya does, with the same rules everywhere:
//
//   import { coachBeat } from './coach.js';
//   const beat = coachBeat('ngunguk', 'l_right', { title, n, score });
//   // beat = { line:{ text, mood, fidget }, quiet, size:'small'|'pop'|'stage', ms, celebrateMs, duo:'joget'|null }
//
// The app sends one event per moment of a lesson and decides only where the character stands on its own screen.
// Moments: l_start · l_right · l_streak (every 3 in a row) · l_wrong · l_reflect · l_done · l_perfect.
//   size 'small'  → stays in its corner, short bubble
//        'pop'    → grows in place for a moment (about 1.5×), then shrinks back
//        'stage'  → takes the whole screen for `celebrateMs`, dances, then goes back to its corner
// A new character only needs PERSONA moves (rig.js) and a `teach` block in lines.js; this file stays the same.
import { say } from './lines.js';

export const COACH_KINDS = ['l_start', 'l_right', 'l_streak', 'l_wrong', 'l_reflect', 'l_done', 'l_perfect'];

// 1.9: on the big moments the other one may come and celebrate too (both dance together, see duo.js). Chance per moment:
export const DUO_CHANCE = { l_streak: 0.4, l_done: 0.55, l_perfect: 0.75 };
const RULES = {
  l_start:   { size: 'small', ms: 7000 },
  l_right:   { size: 'pop', ms: 3600, quiet: 0.55, celebrateMs: 1100 },   // often just a move, no words
  l_streak:  { size: 'stage', ms: 4200, celebrateMs: 2600 },
  l_wrong:   { size: 'small', ms: 3600 },                                  // never big: a miss is not an event
  l_reflect: { size: 'small', ms: 4000 },
  l_done:    { size: 'stage', ms: 7000, celebrateMs: 3000 },
  l_perfect: { size: 'stage', ms: 7000, celebrateMs: 3400 },
};

export function coachBeat(who, kind, ctx = {}, { reducedMotion = false, rand = Math.random } = {}) {
  const r = RULES[kind]; if (!r) return null;
  const line = say(who, kind, ctx); if (!line) return null;
  let size = r.size;
  if (reducedMotion && size === 'stage') size = 'pop';                    // no full-screen motion for people who asked for less
  const duo = size === 'stage' && !reducedMotion && rand() < (DUO_CHANCE[kind] || 0) ? 'joget' : null;   // the app brings the other one in
  return { line, quiet: r.quiet ? rand() < r.quiet : false, size, ms: r.ms, celebrateMs: duo ? Math.max(r.celebrateMs || 0, 4200) : (r.celebrateMs || 0), duo };
}
