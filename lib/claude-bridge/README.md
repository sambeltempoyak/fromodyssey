# claude-bridge 1.2.0

A small, app-agnostic library that lets a person take any part of a web app to **their own Claude** with the
context already written. Built for fromodyssey (Berta's app, 11 Dec 2026); meant to be copied into Ejak's other apps
(Cornelieur, Pawon, Lumbung…). No build step, no dependencies, plain ES modules.

```
lib/claude-bridge/
  brief.js     pure: buildBrief(spec) -> Markdown brief · claudeLink(text, {door,…}) -> {url, prefilled}   (Node-testable)
  ui.js        browser: createBridge(cfg) -> right-click menu, long-press, selection chip, "Take to Claude" sheet, settings card
  bridge.css   styles; every colour comes from the host app's tokens (--card, --ink, --primary, --g-main…) with fallbacks
  README.md    this file
```

## What the person sees
1. **Right-click** anywhere (laptop) or **long-press** (phone) → a small menu: the part's kind and title, then intents
   ("Follow up this opportunity", "Discuss this part", "Improve or develop it", "Copy context"), plus copy/open link.
   Shift + right-click and right-click inside inputs keep the browser's own menu.
2. On a phone, selecting text shows a floating **✦ Discuss in Claude** chip below the selection (the phone's own
   Copy bar sits above it).
3. Choosing an intent opens a **sheet**: intents as chips, optional task checkboxes, a "what do you want to ask" box,
   a preview of the exact text, and the doors: **Open in Claude**, **Open in Claude Code** (only when the intent changes
   the app and the app has a repo), **Copy only**.
4. Opening always **copies the brief to the clipboard first**, then opens Claude. The "done" state tells the person to
   paste if the chat box is empty.
5. A few places get an explicit button (e.g. an opportunity's detail page), so the main workflow is discoverable;
   everything else goes through the menu, so the app doesn't fill up with "Claude" buttons.

## The doors (how Claude is opened) — checked 11 Dec 2026
| door | link | status |
|---|---|---|
| web | `https://claude.ai/new?q=…` | not documented by Anthropic for the web app; worked historically; the clipboard is the fallback |
| desktop | `claude://claude.ai/new?q=…` | documented ("Open Claude Desktop with a link"): prefilled for review, `q` truncated at ~14,000 chars |
| project | `https://claude.ai/project/<uuid>?q=…` or `claude://claude.ai/project/<uuid>?q=…` | project link documented; `q` on it not guaranteed → clipboard |
| code | `https://claude.ai/code/new?q=…&repo=owner/name&branch=…` | documented for Claude Code (web + phone app universal link); needs Claude Code access |

`URL_MAX = 12000` encoded characters: Cloudflare (in front of claude.ai) refuses URLs over 16 KB and Claude Desktop
truncates `q` at ~14,000; encoded length ≥ raw length, so a link that fits is never cut. Longer briefs open Claude
without `q` and rely on the clipboard. The link is opened with a hidden anchor click, not `window.open(…, 'noopener')`
(that returns `null` even on success, which made a naive fallback open Claude twice).

## The brief (what Claude receives)
`buildBrief(spec)` writes Markdown in a fixed order, so Claude always finds things in the same place:
1. greeting naming the app, its purpose and URL;
2. **What I want** (the intent, written *for Claude*), then the person's own words;
3. **What I'm looking at**: place in the app, kind, title, key facts (`fields`, multi-line allowed, empty ones skipped),
   the selected text, the visible text of the part, extra sections, and a link back into the app;
4. **Please help with**: numbered tasks (only the ticked ones);
5. **About me** (profile lines), then any always-on `sections` from the app (1.1.0), **How to work** (rules),
   **So the result can come back into the app** (return paths);
6. appendices (e.g. a data format), after a `---`.
Write intents and tasks as instructions with a concrete output shape ("for each person: name, role, two recent works with
links, why they fit, one opening line"). Always include a "don't invent names, dates, titles or quotes" rule.

## Adopting it in another app (checklist)
1. Copy `lib/claude-bridge/` unchanged. Link `bridge.css` after the app's own CSS. If the app's token names differ,
   set the `--cb-*` variables (top of `bridge.css`) on `:root`.
2. Write a thin adapter (`js/claude.js` in fromodyssey is the model):
   ```js
   import { createBridge } from '../lib/claude-bridge/ui.js';
   const bridge = createBridge({
     lang: 'id' | 'en', app: { name, url, about },
     roots: ['#app'], ignore: '.tabbar, .sidebar',          // where the menu works / never intercepts
     store: '<app>.claude',                                  // NEW localStorage key (per-device settings)
     repo: { name: 'owner/repo', branch: 'main' },           // enables the Claude Code door (omit if no repo)
     profile: () => ['…'], rules: ['…'], page: () => '…', toast,
     sections: ctx => [{ heading, body }],                   // always-on context in every brief (e.g. a journey summary)
     onSend: ({ ctx, intent, tasks, door }) => {},           // log what was taken to Claude
     providers: [{ match: '.card[data-id]', get: async (el, target) => ({ kind, label, title, link, fields, text, intents, defaultIntent }) }],
   });
   bridge.attach();                       // once, lazily (requestIdleCallback + dynamic import) so the app never depends on it
   bridge.open(context, { intent: 'x' }); // explicit buttons
   bridge.open(context, { intent: 'x', go: true }); // one tap: copies the brief and opens Claude at once (call it inside the click)
   bridge.renderSettings(el);             // a settings card: door (browser / desktop app), project link, menu on/off
   ```
3. **Providers**: one per meaningful part (a card, a tracked item, a document, a lesson). The innermost matching
   provider wins; return `null` to fall through. Without a provider the generic one sends the nearest card/section's
   heading and visible text. Mark containers with `data-claude-kind` / `data-claude-title` for cheap context, and
   `data-claude-off` where the menu must never appear (canvases, games).
4. **Intents**: each `{id, icon, label, menuLabel?, ask, tasks?, code?, rules?, back?, appendix?}`. `ask` may be a
   function of the ticked tasks. `code: true` (on the intent or a ticked task) shows the Claude Code door.
   Two base intents (discuss, improve) are added unless `baseIntents: false`.
5. **Return paths**: decide how Claude's answer gets back in (a pasted block parsed by the app, a file in Drive the app
   scans, a commit to the repo). Put the instruction in `back`, and keep the parser pure and tested.
6. Add a "how to read a brief from this app" doc for the Claude that will receive it, and link it from the repo's
   CLAUDE.md (fromodyssey: `docs/claude/README.md`).
7. Test: `node` tests for `brief.js` and the app's parsers; headless browser at 390 and 1280 px (menu, sheet, long-press
   swallow, inputs keep the native menu), contrast of the sheet in light and dark.

## Behaviour details worth keeping
- Long-press = 600 ms without moving more than 10 px. The click that follows the finger lifting is swallowed once
  (`stopImmediatePropagation` in a capture listener), otherwise the card under the finger navigates or the menu's own
  backdrop closes it. If the OS starts a text selection instead, the chip takes over.
- Android fires `contextmenu` on long-press; it is handled like the long-press (no double menu).
- The popover closes on Escape, an outside press, the person's own wheel gesture, a width change or a route change, but
  **not on `scroll` events**: pages re-render and shift under it (background loading, scroll anchoring, even taking a
  screenshot), and that closed the menu under the cursor during testing.
- Every surface sets its own text colour (no inherited light-on-light); touch targets ≥ 40–48 px; `prefers-reduced-motion`
  turns animations off.
- Settings are per device (`store` key): the laptop may use the desktop app, the phone the browser.

## Shared memory with the person's Claude (pattern, 1.1.0)
A brief only carries one moment. For Claude to *know the person's journey*, add a living file it reads first:
the app writes one Markdown "journey book" to the person's Drive (its own folder, overwritten by the app), the brief's
always-on section carries a 5–7 line summary of it plus its exact file name, and the person's Claude writes **new** dated
note files back into a sibling folder (Drive connectors can create but not overwrite), which the app reads, shows and folds
into the book. Point the person's own Claude system (custom instructions or their Gudang) at the book once. fromodyssey:
`js/perjalanan-format.js`, `js/perjalanan.js`, `js/perjalanan-ui.js`, `docs/claude/buku-perjalanan.md`.

## Versions
- 1.2.0 · 24 Dec 2026 · `open(…, { go: true })`: one tap opens Claude, and the sheet starts in its "opened" state with the paste-it-yourself fallback.
- 1.1.0 · 11 Dec 2026 · `cfg.sections` (always-on sections in every brief), `onSend` documented; journey-book pattern above.
- 1.0.0 · 11 Dec 2026 · first version, written for fromodyssey 1.9 (Claude Ejak). Canonical copy: this folder in
  `sambeltempoyak/fromodyssey`. Copies elsewhere should say which version they are and not drift; change here first.
