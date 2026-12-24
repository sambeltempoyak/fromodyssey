// claude-bridge · ui.js — the browser side: right-click menu, long-press on phones, a "✦ Claude" chip on touch
// selections, the "Bawa ke Claude" sheet, and a settings card. App-agnostic: everything app-specific comes in through
// createBridge(cfg). See README.md for the contract and the reasoning.
import { buildBrief, claudeLink, clip, tidy, projectId, BRIDGE_VERSION } from './brief.js';

export { BRIDGE_VERSION };

const TEXT = {
  id: {
    menuLabel: 'Bawa ke Claude', part: 'Bagian aplikasi', copyCtx: 'Salin konteks untuk Claude', copySel: 'Salin teks terpilih',
    openLink: 'Buka tautan di tab baru', copyLink: 'Salin tautan', shiftHint: 'Shift + klik kanan: menu browser biasa',
    chip: 'Bahas di Claude', sheetEyebrow: 'Bawa ke Claude', marked: 'Yang kamu tandai', want: 'Mau apa?', tasks: 'Yang perlu dibahas',
    ask: 'Mau tanya atau minta apa? (boleh kosong)', askPh: 'mis. fokus ke supervisor di Belanda dulu ya', preview: 'Lihat teks yang dikirim',
    open: 'Buka di Claude', openCode: 'Buka di Claude Code', codeNote: 'Claude Code dibuka di repo aplikasi: cocok untuk mengubah aplikasinya sendiri.',
    copyOnly: 'Salin saja', close: 'Tutup', copied: 'Tersalin', copyFail: 'Gagal menyalin otomatis. Buka "Lihat teks yang dikirim", pilih semua, lalu salin.',
    doneTitle: 'Terbuka di Claude ✓', donePrefilled: 'Biasanya pesannya sudah terisi. Periksa sebentar, lalu kirim.',
    doneLong: 'Pesannya panjang, jadi tidak ikut lewat tautan.', donePaste: 'Teksnya sudah tersalin: kalau kolom chat Claude masih kosong, tempel saja (tahan → Tempel di HP, Ctrl+V di laptop).',
    copyAgain: 'Salin lagi', openAgain: 'Buka Claude lagi', settingsHint: 'Claude yang mana? Atur di Aku → Claude-ku.',
    tipTouch: 'Tip: tahan lama di mana saja untuk membahasnya di Claude-mu ✦', tipMouse: 'Tip: klik kanan di mana saja untuk membahasnya di Claude-mu ✦',
    setTitle: 'Claude-ku', setIntro: 'Klik kanan (laptop) atau tahan lama (HP) di bagian mana pun, lalu pilih “Bahas di Claude”. Aplikasi menyusun konteksnya, membuka Claude milikmu, dan selalu ikut menyalin teksnya.',
    setDoor: 'Buka Claude lewat', doorWeb: '🌐 Browser', doorDesktop: '💻 Aplikasi laptop', doorHelp: 'Browser = claude.ai (juga di HP). Aplikasi laptop = Claude Desktop yang terpasang di laptop ini.',
    setProject: 'Project Claude-ku (opsional)', setProjectHelp: 'Tempel tautan Project (https://claude.ai/project/…) kalau obrolan dari aplikasi ini sebaiknya masuk ke sana. Kosongkan untuk obrolan baru biasa.',
    setProjectBad: 'Itu bukan tautan Project Claude. Bentuknya https://claude.ai/project/ lalu kode panjang.',
    setMenu: 'Menu klik kanan & tahan lama', on: 'Nyala', off: 'Mati', saved: 'Tersimpan', perDevice: 'Pengaturan ini per perangkat.',
    codeRule: repo => `Sesi ini dibuka di repo ${repo}. Sebelum mengubah apa pun, baca CLAUDE.md di repo itu dan ikuti aturannya.`,
  },
  en: {
    menuLabel: 'Take to Claude', part: 'Part of the app', copyCtx: 'Copy context for Claude', copySel: 'Copy selected text',
    openLink: 'Open link in new tab', copyLink: 'Copy link', shiftHint: 'Shift + right-click: normal browser menu',
    chip: 'Discuss in Claude', sheetEyebrow: 'Take to Claude', marked: 'What you selected', want: 'What do you want?', tasks: 'What to cover',
    ask: 'Anything to ask or add? (optional)', askPh: 'e.g. focus on supervisors in the Netherlands first', preview: 'See the text that will be sent',
    open: 'Open in Claude', openCode: 'Open in Claude Code', codeNote: 'Claude Code opens on the app repo: for changing the app itself.',
    copyOnly: 'Copy only', close: 'Close', copied: 'Copied', copyFail: 'Could not copy automatically. Open "See the text", select all and copy.',
    doneTitle: 'Opened in Claude ✓', donePrefilled: 'The message is usually filled in already. Check it, then send.',
    doneLong: 'The message is long, so it could not travel in the link.', donePaste: 'The text is on your clipboard: if the chat box is empty, paste it (long-press → Paste on a phone, Ctrl+V on a laptop).',
    copyAgain: 'Copy again', openAgain: 'Open Claude again', settingsHint: 'Which Claude? Set it in Settings → My Claude.',
    tipTouch: 'Tip: long-press anywhere to discuss it in your Claude ✦', tipMouse: 'Tip: right-click anywhere to discuss it in your Claude ✦',
    setTitle: 'My Claude', setIntro: 'Right-click (laptop) or long-press (phone) on any part, then choose “Discuss in Claude”. The app writes the context, opens your Claude and always copies the text too.',
    setDoor: 'Open Claude in', doorWeb: '🌐 Browser', doorDesktop: '💻 Desktop app', doorHelp: 'Browser = claude.ai (phones too). Desktop app = Claude Desktop installed on this computer.',
    setProject: 'My Claude Project (optional)', setProjectHelp: 'Paste a Project link (https://claude.ai/project/…) if chats from this app should go there. Leave empty for a normal new chat.',
    setProjectBad: "That isn't a Claude Project link. It looks like https://claude.ai/project/ and a long code.",
    setMenu: 'Right-click & long-press menu', on: 'On', off: 'Off', saved: 'Saved', perDevice: 'These settings are per device.',
    codeRule: repo => `This session is opened on the repo ${repo}. Before changing anything, read CLAUDE.md in that repo and follow it.`,
  },
};

const BASE_INTENTS = {
  id: [
    { id: 'bahas', icon: '💬', label: 'Bahas bagian ini di Claude', ask: 'Aku ingin membahas bagian ini bersamamu. Mulai dengan menjelaskan singkat apa yang kamu tangkap dari bagian ini, lalu tanyakan satu hal tentang apa yang ingin aku capai sebelum masuk lebih dalam.' },
    { id: 'perbaiki', icon: '✨', label: 'Perbaiki atau kembangkan', code: true, ask: 'Bantu aku memperbaiki atau mengembangkan bagian ini. Kalau ini tulisan atau isi, beri saran yang konkret lalu versi perbaikannya. Kalau yang perlu berubah adalah aplikasinya sendiri (tampilan, fitur, isi bawaan), jelaskan usulan perubahannya dengan jelas dan sederhana; kalau kamu bekerja di repo aplikasinya, kerjakan sesuai CLAUDE.md repo itu.' },
  ],
  en: [
    { id: 'bahas', icon: '💬', label: 'Discuss this part in Claude', ask: "I'd like to discuss this part with you. Start by saying briefly what you understand from it, then ask me one question about what I want to achieve before going deeper." },
    { id: 'perbaiki', icon: '✨', label: 'Improve or develop it', code: true, ask: "Help me improve or develop this part. If it's writing or content, give concrete suggestions and then an improved version. If the app itself should change (layout, feature, built-in content), describe the change clearly and simply; if you are working in the app's repo, follow its CLAUDE.md." },
  ],
};

const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
const OWN = '.cb-menu, .cb-sheet-bg, .cb-chip, .cb-menu-bg';
const h = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vis = el => tidy(el && (el.innerText || el.textContent) || '');
const safe = f => { try { return f(); } catch (e) { console.warn('claude-bridge', e); return null; } };

/**
 * cfg = {
 *   lang: 'id'|'en', app: {name, url, about},
 *   roots: ['#app'],                  // where the menu works (selectors); default ['body']
 *   ignore: '.tabbar, .sidebar',      // never intercept here (plus inputs and [data-claude-off])
 *   store: 'myapp.claude',            // localStorage key for this device's settings
 *   repo: {name:'owner/repo', branch:'main'},   // enables the Claude Code door
 *   profile: () => ['…'], rules: ['…'], page: () => 'Peluang', link: () => location.href,
 *   sections: ctx => [{heading, body}],   // always-on context added to every brief (1.1.0), e.g. a journey summary
 *   onSend: ({ctx, intent, tasks, door, length}) => …,   // called after a brief is sent (e.g. to log it)
 *   providers: [{match: '.card[data-id]', get: async (el, target) => context|null}],
 *   intents: [...] (replace the two defaults), toast: msg => …
 * }
 * context = {kind, label, title, page?, link?, fields:[[k,v]], text, sections:[{heading,body}],
 *            intents:[{id, icon, label, ask, tasks:[{id,label,ask,on,code,appendix,back}], code, rules, back, appendix}],
 *            defaultIntent:'id', baseIntents:true}
 */
export function createBridge(cfg = {}) {
  const lang = cfg.lang || 'id';
  const T = { ...TEXT[lang] || TEXT.id, ...(cfg.texts || {}) };
  const STORE = cfg.store || 'claude-bridge';
  const roots = cfg.roots || ['body'];
  const ignore = [EDITABLE, OWN, '[data-claude-off]', cfg.ignore].filter(Boolean).join(', ');
  const baseIntents = cfg.intents || BASE_INTENTS[lang] || BASE_INTENTS.id;
  const providers = [...(cfg.providers || [])];
  const toast = cfg.toast || (() => {});

  /* ---------- this device's settings ---------- */
  const prefs = () => { try { return { door: 'web', project: '', menu: true, tip: false, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch (_) { return { door: 'web', project: '', menu: true, tip: false }; } };
  const setPrefs = p => { try { localStorage.setItem(STORE, JSON.stringify({ ...prefs(), ...p })); } catch (_) {} };

  /* ---------- clipboard + opening ---------- */
  function copy(text) {
    // Called inside the click: iOS only allows clipboard writes during a user gesture.
    try {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
    } catch (_) {}
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
    ta.remove(); return ok;
  }
  function openUrl(url) {
    // An anchor click, not window.open(..., 'noopener'): that call returns null even when it worked, so a
    // "popup blocked?" fallback would open Claude twice. claude:// links go to the desktop app without leaving the page.
    const a = document.createElement('a'); a.href = url; a.rel = 'noopener';
    if (/^https?:/i.test(url)) a.target = '_blank';
    a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    return true;
  }
  function linkFor(text, door) {
    const p = prefs();
    if (door === 'code') return claudeLink(text, { door: 'code', repo: cfg.repo && cfg.repo.name, branch: cfg.repo && cfg.repo.branch });
    if (p.project && projectId(p.project)) return claudeLink(text, { door: 'project', project: p.project, app: p.door });
    return claudeLink(text, { door: p.door === 'desktop' ? 'desktop' : 'web' });
  }

  /* ---------- context ---------- */
  function inRoots(el) { return !!(el && roots.some(r => el.closest(r))); }
  async function contextFor(target, selection = '') {
    let best = null;
    for (const p of providers) {
      const m = target && target.closest && target.closest(p.match);
      if (m && (!best || best.el.contains(m))) best = { el: m, p };
    }
    let ctx = null;
    const tries = best ? [best, ...providers.filter(p => p !== best.p).map(p => ({ p, el: target.closest(p.match) })).filter(x => x.el)] : [];
    for (const t of tries) {
      try { ctx = await Promise.race([t.p.get(t.el, target), new Promise(r => setTimeout(() => r(null), 1500))]); } catch (e) { console.warn('claude-bridge provider', e); ctx = null; }
      if (ctx) break;
    }
    ctx = ctx || generic(target);
    if (selection) ctx.selection = selection;
    return ctx;
  }
  function generic(target) {
    const el = (target && target.closest && target.closest('[data-claude-title], .card, section, article, li, tr, figure, [role=dialog], .modal')) || null;
    const page = cfg.page ? cfg.page() : document.title;
    if (!el) {
      const main = document.querySelector(roots[0]);
      const h1 = main && main.querySelector('h1');
      return { kind: 'halaman', label: T.part, title: tidy((h1 && h1.innerText) || page), text: clip(vis(main), 3000) };
    }
    const hd = el.querySelector('h1, h2, h3, h4');
    const title = el.dataset.claudeTitle || (hd && vis(hd)) || clip(vis(el), 80);
    return { kind: el.dataset.claudeKind || 'bagian', label: el.dataset.claudeLabel || T.part, title: clip(title, 140), text: clip(vis(el), 3000) };
  }
  const intentsOf = ctx => {
    const own = ctx.intents || [];
    const base = ctx.baseIntents === false ? [] : baseIntents.filter(b => !own.some(o => o.id === b.id));
    return [...own, ...base];
  };

  /* ---------- brief ---------- */
  function compose(ctx, intent, taskIds, question, door) {
    const tasks = (intent.tasks || []).filter(t => taskIds.includes(t.id));
    const pick = k => [...[].concat(intent[k] || []), ...tasks.flatMap(t => [].concat(t[k] || []))];
    const rules = [...(cfg.rules || []), ...pick('rules')];
    if (door === 'code' && cfg.repo) rules.unshift(T.codeRule(cfg.repo.name));
    return buildBrief({
      lang, app: cfg.app || { name: document.title },
      intent: { label: intent.label, ask: typeof intent.ask === 'function' ? intent.ask(tasks) : intent.ask },
      question,
      context: { ...ctx, page: ctx.page || (cfg.page && cfg.page()), link: ctx.link || (cfg.link ? cfg.link() : location.href) },
      tasks: tasks.map(t => ({ label: t.label, ask: t.ask })),
      profile: cfg.profile ? cfg.profile() : [],
      extra: cfg.sections ? [].concat(safe(() => cfg.sections(ctx)) || []) : [],
      rules, back: pick('back'), appendix: pick('appendix'),
    });
  }

  /* ---------- the sheet ---------- */
  let sheetEl = null;
  function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; document.removeEventListener('keydown', sheetKey); } }
  const sheetKey = e => { if (e.key === 'Escape') closeSheet(); };

  /** Open the sheet for a context. opts: {intent, tasks:[ids], question, go}
   *  go: true = don't ask first: copy the brief, open Claude, and show the sheet in its "opened" state. Call it inside a click. */
  async function open(ctxOrPromise, opts = {}) {
    closeMenu(); closeSheet();
    const ctx = await ctxOrPromise;
    const intents = intentsOf(ctx);
    let intent = intents.find(i => i.id === (opts.intent || ctx.defaultIntent)) || intents[0];
    const chosen = {};
    const pre = it => { chosen[it.id] = new Set(opts.tasks && it.id === (opts.intent || ctx.defaultIntent) ? opts.tasks : (it.tasks || []).filter(t => t.on !== false).map(t => t.id)); };
    intents.forEach(pre);
    const bg = document.createElement('div');
    bg.className = 'cb-sheet-bg'; bg.setAttribute('data-claude-off', '');
    bg.innerHTML = `<div class="cb-sheet" role="dialog" aria-modal="true" aria-labelledby="cbTitle">
      <div class="cb-sheet-top"><span class="cb-eyebrow">✦ ${h(T.sheetEyebrow)}</span><button type="button" class="cb-x" data-cb="close" aria-label="${h(T.close)}">×</button></div>
      <h2 id="cbTitle" class="cb-title">${h(clip(ctx.title || ctx.label || '', 160))}</h2>
      <div class="cb-sub">${h([ctx.label, ctx.page || (cfg.page && cfg.page())].filter(Boolean).join(' · '))}</div>
      ${ctx.selection ? `<div class="cb-marked"><span>${h(T.marked)}</span><blockquote>${h(clip(ctx.selection, 280))}</blockquote></div>` : ''}
      <div class="cb-body"></div>
    </div>`;
    document.body.appendChild(bg); sheetEl = bg;
    document.addEventListener('keydown', sheetKey);
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-cb="close"]')) closeSheet(); });
    const body = bg.querySelector('.cb-body');
    let question = opts.question || '';

    const draw = () => {
      const tasks = intent.tasks || [];
      const codeOk = !!cfg.repo && (intent.code || tasks.some(t => t.code && chosen[intent.id].has(t.id)));
      body.innerHTML = `
        ${intents.length > 1 ? `<div class="cb-label">${h(T.want)}</div><div class="cb-intents" role="radiogroup">${intents.map(i => `<button type="button" role="radio" aria-checked="${i === intent}" class="cb-intent ${i === intent ? 'on' : ''}" data-int="${h(i.id)}"><span aria-hidden="true">${h(i.icon || '•')}</span>${h(i.label)}</button>`).join('')}</div>` : ''}
        ${tasks.length ? `<div class="cb-label">${h(T.tasks)}</div><div class="cb-tasks">${tasks.map(t => `<label class="cb-task"><input type="checkbox" data-task="${h(t.id)}" ${chosen[intent.id].has(t.id) ? 'checked' : ''}><span><b>${h(t.icon ? t.icon + ' ' : '')}${h(t.label)}</b>${t.hint ? `<small>${h(t.hint)}</small>` : ''}</span></label>`).join('')}</div>` : ''}
        <label class="cb-label" for="cbAsk">${h(T.ask)}</label>
        <textarea id="cbAsk" class="cb-ask" rows="2" placeholder="${h(T.askPh)}">${h(question)}</textarea>
        <details class="cb-prev"><summary>${h(T.preview)}</summary><pre class="cb-pre"></pre></details>
        <div class="cb-acts">
          <button type="button" class="cb-btn primary" data-go="chat">💬 ${h(T.open)}</button>
          ${codeOk ? `<button type="button" class="cb-btn" data-go="code">🛠 ${h(T.openCode)}</button>` : ''}
          <button type="button" class="cb-btn ghost" data-go="copy">📋 ${h(T.copyOnly)}</button>
        </div>
        ${codeOk ? `<p class="cb-note">${h(T.codeNote)}</p>` : ''}
        <p class="cb-note">${h(T.settingsHint)}</p>`;
      const pre = body.querySelector('.cb-pre');
      const refresh = () => { pre.textContent = compose(ctx, intent, [...chosen[intent.id]], question, 'chat'); };
      body.querySelector('details').addEventListener('toggle', refresh);
      body.querySelectorAll('[data-int]').forEach(b => b.onclick = () => { intent = intents.find(i => i.id === b.dataset.int) || intent; draw(); });
      body.querySelectorAll('[data-task]').forEach(cb => cb.onchange = () => { cb.checked ? chosen[intent.id].add(cb.dataset.task) : chosen[intent.id].delete(cb.dataset.task); draw(); });
      const ask = body.querySelector('#cbAsk');
      ask.oninput = () => { question = ask.value; if (body.querySelector('details').open) refresh(); };
      body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    };
    const go = how => {
      const door = how === 'code' ? 'code' : 'chat';
      const text = compose(ctx, intent, [...chosen[intent.id]], question, door);
      const copying = copy(text);
      if (how === 'copy') { copying.then(ok => setStatus(ok ? T.copied : T.copyFail, !ok)); return; }
      const link = linkFor(text, door);
      openUrl(link.url);
      copying.then(ok => done(link, text, ok));
      if (cfg.onSend) try { cfg.onSend({ ctx, intent: intent.id, tasks: [...chosen[intent.id]], door, length: text.length }); } catch (_) {}
    };
    const setStatus = (msg, bad) => {
      let s = body.querySelector('.cb-status'); if (!s) { s = document.createElement('p'); s.className = 'cb-status'; s.setAttribute('role', 'status'); body.appendChild(s); }
      s.textContent = msg; s.classList.toggle('bad', !!bad);
    };
    const done = (link, text, ok) => {
      if (!sheetEl) return;
      body.innerHTML = `<div class="cb-done">
        <h3>${h(T.doneTitle)}</h3>
        ${link.prefilled ? `<p>${h(T.donePrefilled)}</p>` : `<p>${h(T.doneLong)}</p>`}
        <p>${h(ok ? T.donePaste : T.copyFail)}</p>
        <div class="cb-acts"><button type="button" class="cb-btn" data-cb="again">📋 ${h(T.copyAgain)}</button><a class="cb-btn ghost" href="${h(link.url)}" ${/^https?:/i.test(link.url) ? 'target="_blank" rel="noopener"' : ''}>↗ ${h(T.openAgain)}</a><button type="button" class="cb-btn ghost" data-cb="close">${h(T.close)}</button></div>
        <details class="cb-prev"><summary>${h(T.preview)}</summary><pre class="cb-pre">${h(text)}</pre></details>
      </div>`;
      body.querySelector('[data-cb="again"]').onclick = () => copy(text).then(r => setStatus(r ? T.copied : T.copyFail, !r));
    };
    draw();
    if (opts.go) go('chat');
    setTimeout(() => { const f = bg.querySelector('.cb-intent.on, #cbAsk, .cb-done button'); if (f) f.focus({ preventScroll: true }); }, 30);
    return { close: closeSheet };
  }

  /* ---------- the menu ---------- */
  let menuEl = null, menuBg = null, lastFocus = null, menuW = 0;
  function closeMenu() {
    if (menuEl) { menuEl.remove(); menuEl = null; }
    if (menuBg) { menuBg.remove(); menuBg = null; }
    document.removeEventListener('keydown', menuKey, true);
    if (lastFocus && document.contains(lastFocus)) try { lastFocus.focus({ preventScroll: true }); } catch (_) {}
    lastFocus = null;
  }
  const menuKey = e => {
    if (!menuEl) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = [...menuEl.querySelectorAll('[role=menuitem]')];
      const i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  };

  /** Show the menu for a target. how: {x, y, touch, selection} */
  async function menuFor(target, how = {}) {
    closeMenu();
    lastFocus = document.activeElement;
    const selection = how.selection != null ? how.selection : currentSelection();
    const ctx = await contextFor(target, selection);
    const link = target.closest && target.closest('a[href]');
    const href = link && link.href && !/^javascript:/i.test(link.getAttribute('href') || '') ? link.href : '';
    const intents = intentsOf(ctx);
    const m = document.createElement('div');
    m.className = 'cb-menu' + (how.touch ? ' cb-sheetlike' : '');
    m.setAttribute('role', 'menu'); m.setAttribute('aria-label', T.menuLabel); m.setAttribute('data-claude-off', '');
    m.innerHTML = `<div class="cb-menu-h"><span class="cb-spark" aria-hidden="true">✦</span><span><b>${h(ctx.label || T.part)}</b><small>${h(clip(ctx.title || '', 70))}</small></span></div>
      ${intents.map(i => `<button type="button" role="menuitem" data-int="${h(i.id)}"><span aria-hidden="true">${h(i.icon || '•')}</span>${h(i.menuLabel || i.label)}</button>`).join('')}
      <button type="button" role="menuitem" data-act="copyctx"><span aria-hidden="true">📋</span>${h(T.copyCtx)}</button>
      ${selection || href ? '<div class="cb-sep" role="separator"></div>' : ''}
      ${selection ? `<button type="button" role="menuitem" data-act="copysel"><span aria-hidden="true">⧉</span>${h(T.copySel)}</button>` : ''}
      ${href ? `<button type="button" role="menuitem" data-act="openlink"><span aria-hidden="true">↗</span>${h(T.openLink)}</button><button type="button" role="menuitem" data-act="copylink"><span aria-hidden="true">🔗</span>${h(T.copyLink)}</button>` : ''}
      ${how.touch ? '' : `<small class="cb-hint">${h(T.shiftHint)}</small>`}`;
    if (how.touch) {
      menuBg = document.createElement('div'); menuBg.className = 'cb-menu-bg'; menuBg.setAttribute('data-claude-off', '');
      menuBg.addEventListener('click', closeMenu);
      document.body.appendChild(menuBg);
    }
    document.body.appendChild(m); menuEl = m; menuW = innerWidth;
    if (!how.touch) {
      let x = how.x, y = how.y;
      if (!x && !y && target.getBoundingClientRect) { const r = target.getBoundingClientRect(); x = r.left + 12; y = r.top + Math.min(r.height, 40); }
      const w = m.offsetWidth, hh = m.offsetHeight, vw = innerWidth, vh = innerHeight;
      m.style.left = Math.max(8, Math.min(x, vw - w - 8)) + 'px';
      m.style.top = Math.max(8, y + hh > vh - 8 ? vh - hh - 8 : y) + 'px';
    }
    m.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.int) { open(ctx, { intent: b.dataset.int }); return; }
      const a = b.dataset.act;
      closeMenu();
      if (a === 'copyctx') { const i = intents.find(x => x.id === ctx.defaultIntent) || intents[0]; copy(compose(ctx, i, (i.tasks || []).filter(t => t.on !== false).map(t => t.id), '', 'chat')).then(ok => toast(ok ? T.copied : T.copyFail)); }
      if (a === 'copysel') copy(selection).then(ok => toast(ok ? T.copied : T.copyFail));
      if (a === 'copylink') copy(href).then(ok => toast(ok ? T.copied : T.copyFail));
      if (a === 'openlink') window.open(href, '_blank', 'noopener');
    });
    document.addEventListener('keydown', menuKey, true);
    const first = m.querySelector('[role=menuitem]'); if (first) first.focus({ preventScroll: true });
  }

  /* ---------- gestures ---------- */
  function currentSelection() {
    const s = window.getSelection && window.getSelection();
    if (!s || s.isCollapsed) return '';
    const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
    if (!n || !inRoots(n) || n.closest(ignore)) return '';
    return clip(s.toString(), 4000);
  }
  const usable = t => t && t.nodeType === 1 && inRoots(t) && !t.closest(ignore) && prefs().menu !== false;

  // After a long-press opens the menu, the finger lifts and the browser sends one click to whatever is underneath
  // (the card that would navigate, or the menu's own backdrop). swallowUntil eats exactly that click.
  let pType = 'mouse', press = null, swallowUntil = 0, chipEl = null, chipText = '', chipTarget = null;
  const onPointerDown = e => {
    pType = e.pointerType || 'mouse';
    if (menuEl && !e.target.closest('.cb-menu')) closeMenu();
    if (pType === 'mouse' || !usable(e.target)) return;
    const t = e.target, x = e.clientX, y = e.clientY;
    clearTimeout(press && press.timer);
    press = { x, y, t, fired: false, timer: setTimeout(() => {
      if (!press) return;
      if (currentSelection()) { press = null; return; }   // the OS started a text selection: the chip handles it
      press.fired = true; swallowUntil = Date.now() + 1200;
      try { navigator.vibrate && navigator.vibrate(8); } catch (_) {}
      menuFor(t, { touch: true });
    }, 600) };
  };
  const cancelPress = e => { if (!press) return; if (e && e.type === 'pointermove' && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10) return; clearTimeout(press.timer); press = null; };
  const onClickCapture = e => {
    if (!swallowUntil) return;
    const live = Date.now() < swallowUntil; swallowUntil = 0;
    if (live && !e.target.closest('.cb-menu [role=menuitem]')) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const onContextMenu = e => {
    if (e.shiftKey || !usable(e.target)) return;
    if (pType !== 'mouse') {
      if (press && press.fired) { e.preventDefault(); return; }       // our long-press already opened the menu
      if (currentSelection()) return;                               // let the phone handle text selection
      clearTimeout(press && press.timer); press = null;
      e.preventDefault(); swallowUntil = Date.now() + 1200;
      menuFor(e.target, { touch: true });
      return;
    }
    e.preventDefault();
    menuFor(e.target, { x: e.clientX, y: e.clientY });
  };

  /* selection chip (touch only: on a laptop, right-click does the job) */
  let selTimer = 0;
  const hideChip = () => { if (chipEl) chipEl.hidden = true; };
  const onSelection = () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      if (pType === 'mouse' || prefs().menu === false) return hideChip();
      const s = window.getSelection(); const text = currentSelection();
      if (!text || text.length < 2) return hideChip();
      const r = s.getRangeAt(0).getBoundingClientRect();
      if (!r || (!r.width && !r.height)) return hideChip();
      if (!chipEl) {
        chipEl = document.createElement('button'); chipEl.type = 'button'; chipEl.className = 'cb-chip'; chipEl.setAttribute('data-claude-off', '');
        chipEl.innerHTML = `<span aria-hidden="true">✦</span> ${h(T.chip)}`;
        chipEl.addEventListener('pointerdown', e => e.preventDefault());   // keep the selection alive while tapping
        chipEl.addEventListener('click', () => { const t = chipTarget; const sel = chipText; hideChip(); if (t) menuFor(t, { touch: true, selection: sel }); });
        document.body.appendChild(chipEl);
      }
      chipText = text;
      const n = s.anchorNode; chipTarget = n && (n.nodeType === 1 ? n : n.parentElement);
      chipEl.hidden = false;
      placeChip(r);
    }, 280);
  };
  function placeChip(r) {
    if (!chipEl || chipEl.hidden) return;
    if (!r) { const s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return hideChip(); r = s.getRangeAt(0).getBoundingClientRect(); }
    const w = chipEl.offsetWidth || 150, top = r.bottom + 12 + 40 > innerHeight ? r.top - 52 : r.bottom + 12;   // below the text: the phone's own Copy bar sits above it
    chipEl.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px';
    chipEl.style.top = Math.max(8, top) + 'px';
  }

  let attached = false;
  function attach() {
    if (attached) return; attached = true;
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', cancelPress, { capture: true, passive: true });
    document.addEventListener('pointerup', cancelPress, true);
    document.addEventListener('pointercancel', cancelPress, true);
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('selectionchange', onSelection);
    // Scroll: the chip follows its text. The popover closes on the person's own wheel gesture only, not on scroll
    // events: pages re-render and shift under it (background loading, scroll anchoring), and that must not close it.
    let raf = 0;
    window.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => placeChip()); }, { passive: true, capture: true });
    window.addEventListener('wheel', e => { if (menuEl && !menuEl.classList.contains('cb-sheetlike') && !e.target.closest('.cb-menu')) closeMenu(); }, { passive: true, capture: true });
    window.addEventListener('hashchange', () => { closeMenu(); closeSheet(); hideChip(); });
    // only a real width change (rotation, window resize); phones fire resize when the address bar slides
    window.addEventListener('resize', () => { if (menuEl && !menuEl.classList.contains('cb-sheetlike') && innerWidth !== menuW) closeMenu(); });
    const p = prefs();
    if (!p.tip && p.menu !== false) setTimeout(() => {
      const touch = matchMedia && matchMedia('(hover: none)').matches;
      toast(touch ? T.tipTouch : T.tipMouse); setPrefs({ tip: true });
    }, 5000);
  }

  /* ---------- settings card ---------- */
  function renderSettings(el) {
    const p = prefs();
    el.innerHTML = `<h2>✦ ${h(T.setTitle)}</h2>
      <p class="muted" style="margin-top:0">${h(T.setIntro)}</p>
      <div class="cb-label">${h(T.setDoor)}</div>
      <div class="seg cb-seg" role="group" aria-label="${h(T.setDoor)}">${[['web', T.doorWeb], ['desktop', T.doorDesktop]].map(([v, l]) => `<button type="button" data-door="${v}" class="${p.door === v ? 'on' : ''}" aria-pressed="${p.door === v}">${h(l)}</button>`).join('')}</div>
      <small class="muted">${h(T.doorHelp)}</small>
      <label class="cb-label" for="cbProj">${h(T.setProject)}</label>
      <input type="url" id="cbProj" inputmode="url" autocomplete="off" placeholder="https://claude.ai/project/…" value="${h(p.project || '')}">
      <small class="muted">${h(T.setProjectHelp)}</small>
      <div class="cb-label">${h(T.setMenu)}</div>
      <div class="seg cb-seg" role="group" aria-label="${h(T.setMenu)}">${[[true, T.on], [false, T.off]].map(([v, l]) => `<button type="button" data-menu="${v}" class="${(p.menu !== false) === v ? 'on' : ''}" aria-pressed="${(p.menu !== false) === v}">${h(l)}</button>`).join('')}</div>
      <p class="muted" style="font-size:13px;margin-bottom:0">${h(T.perDevice)}</p>`;
    el.querySelectorAll('[data-door]').forEach(b => b.onclick = () => { setPrefs({ door: b.dataset.door }); renderSettings(el); toast(T.saved); });
    el.querySelectorAll('[data-menu]').forEach(b => b.onclick = () => { setPrefs({ menu: b.dataset.menu === 'true' }); renderSettings(el); toast(T.saved); });
    const pi = el.querySelector('#cbProj');
    pi.onchange = () => {
      const v = pi.value.trim();
      if (v && !projectId(v)) { toast(T.setProjectBad); return; }
      setPrefs({ project: v ? 'https://claude.ai/project/' + projectId(v) : '' }); toast(T.saved);
    };
  }

  return {
    version: BRIDGE_VERSION, attach, open, menuFor, contextFor, compose, renderSettings, prefs, setPrefs, copy,
    register(p) { providers.push(p); }, closeAll() { closeMenu(); closeSheet(); hideChip(); },
  };
}
