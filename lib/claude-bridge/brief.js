// claude-bridge · brief.js — pure functions (no DOM): turn "what the person is looking at" into a clear brief for
// their own Claude, and turn that brief into a link that opens Claude. App-agnostic; see README.md.
// Used by ui.js in the browser and by Node tests.

export const BRIDGE_VERSION = '1.1.0';

/** Encoded length of the q= value above which we open Claude without prefill and rely on the clipboard.
 *  Why 12,000: Cloudflare (in front of claude.ai) refuses URLs over 16 KB, and Claude Desktop truncates q at
 *  ~14,000 characters. Encoded length is always ≥ the raw length, so a link that fits is never truncated. */
export const URL_MAX = 12000;

const LANG = {
  id: {
    hello: (app) => `Halo Claude! Pesan ini aku kirim dari **${app.name}**${app.about ? `, ${app.about}` : ''}${app.url ? ` (${app.url})` : ''}.`,
    want: 'Yang aku mau', ownWords: 'Dengan kata-kataku sendiri', looking: 'Yang sedang aku lihat',
    where: 'Tempat di aplikasi', kind: 'Jenis', title: 'Judul', link: 'Buka lagi di aplikasi',
    selection: 'Teks yang aku tandai', text: 'Isi bagian ini (seperti tampil di layar)', tasks: 'Tolong bantu dengan',
    about: 'Tentang aku', rules: 'Cara kerjamu', back: 'Supaya hasilnya bisa masuk lagi ke aplikasi', appendix: 'Lampiran',
    cut: '…(dipotong)',
  },
  en: {
    hello: (app) => `Hi Claude! I'm sending this from **${app.name}**${app.about ? `, ${app.about}` : ''}${app.url ? ` (${app.url})` : ''}.`,
    want: 'What I want', ownWords: 'In my own words', looking: "What I'm looking at",
    where: 'Place in the app', kind: 'Kind', title: 'Title', link: 'Open again in the app',
    selection: 'Text I selected', text: 'This part as shown on screen', tasks: 'Please help with',
    about: 'About me', rules: 'How to work', back: 'So the result can come back into the app', appendix: 'Appendix',
    cut: '…(cut)',
  },
};
export const langOf = l => LANG[l] || LANG.id;

/** Collapse whitespace runs, keep paragraph breaks, trim. */
export function tidy(s) {
  return String(s == null ? '' : s).replace(/\r/g, '').replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
/** Cut to n characters at a word boundary, marking the cut. */
export function clip(s, n, mark = '…') {
  s = tidy(s);
  if (!n || s.length <= n) return s;
  const cut = s.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > n * 0.7 ? cut.slice(0, sp) : cut).trimEnd() + ' ' + mark;
}
export const quote = s => tidy(s).split('\n').map(l => '> ' + l).join('\n');

const list = a => (Array.isArray(a) ? a : a ? [a] : []).filter(Boolean);

/**
 * Build the brief (Markdown) for the person's own Claude.
 * spec = {
 *   lang: 'id'|'en', app: {name, url, about},
 *   intent: {label, ask},                 // what they want, in one paragraph for Claude
 *   question: '…',                        // their own words, optional
 *   context: {label, title, page, link, fields:[[k,v]], selection, text, sections:[{heading, body}]},
 *   tasks: [{label, ask}],                // numbered tasks (already selected)
 *   profile: ['…'], extra: [{heading, body}],   // always-on sections from the app (e.g. a journey summary), after About me
 *   rules: ['…'], back: ['…'],
 *   appendix: [{heading, body}],
 *   limits: {selection: 2000, text: 3000}
 * }
 */
export function buildBrief(spec = {}) {
  const L = langOf(spec.lang);
  const app = spec.app || { name: 'app' };
  const c = spec.context || {};
  const lim = { selection: 2000, text: 3000, ...(spec.limits || {}) };
  const out = [L.hello(app), ''];

  if (spec.intent && (spec.intent.ask || spec.intent.label)) {
    out.push(`## ${L.want}`, tidy(spec.intent.ask || spec.intent.label));
    if (tidy(spec.question)) out.push('', `**${L.ownWords}:** ${tidy(spec.question)}`);
    out.push('');
  } else if (tidy(spec.question)) {
    out.push(`## ${L.want}`, tidy(spec.question), '');
  }

  const facts = [];
  if (c.page) facts.push([L.where, c.page]);
  if (c.label) facts.push([L.kind, c.label]);
  if (c.title) facts.push([L.title, c.title]);
  for (const f of list(c.fields)) if (f && f[0] && tidy(f[1])) facts.push([f[0], f[1]]);
  if (c.link) facts.push([L.link, c.link]);
  if (facts.length || c.selection || c.text || list(c.sections).length) {
    out.push(`## ${L.looking}`);
    for (const [k, v] of facts) {
      const val = tidy(v);
      out.push(val.includes('\n') ? `- ${k}:\n${val.split('\n').map(l => '  ' + l).join('\n')}` : `- ${k}: ${val}`);
    }
    if (tidy(c.selection)) out.push('', `### ${L.selection}`, quote(clip(c.selection, lim.selection, L.cut)));
    if (tidy(c.text) && tidy(c.text) !== tidy(c.selection)) out.push('', `### ${L.text}`, quote(clip(c.text, lim.text, L.cut)));
    for (const s of list(c.sections)) if (s && tidy(s.body)) out.push('', `### ${s.heading}`, tidy(s.body));
    out.push('');
  }

  const tasks = list(spec.tasks);
  if (tasks.length) {
    out.push(`## ${L.tasks}`);
    tasks.forEach((t, i) => out.push(`${i + 1}. ${t.label ? `**${tidy(t.label)}.** ` : ''}${tidy(t.ask)}`));
    out.push('');
  }
  const prof = list(spec.profile);
  if (prof.length) out.push(`## ${L.about}`, ...prof.map(p => '- ' + tidy(p)), '');
  for (const x of list(spec.extra)) if (x && x.heading && tidy(x.body)) out.push(`## ${tidy(x.heading)}`, tidy(x.body), '');
  const rules = list(spec.rules);
  if (rules.length) out.push(`## ${L.rules}`, ...rules.map(r => '- ' + tidy(r)), '');
  const back = list(spec.back);
  if (back.length) out.push(`## ${L.back}`, ...back.map(r => '- ' + tidy(r)), '');
  for (const a of list(spec.appendix)) if (a && tidy(a.body)) out.push('---', `## ${L.appendix}: ${a.heading}`, String(a.body).trim(), '');
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/**
 * Where a brief can go. door:
 *  'web'     https://claude.ai/new?q=…            (new chat in the browser; prefill not documented for the web, so the clipboard is the fallback)
 *  'desktop' claude://claude.ai/new?q=…           (Claude Desktop, documented; prefilled for review, ~14k chars)
 *  'project' a project link, + ?q=…               (web or claude:// form, depending on opts.app)
 *  'code'    https://claude.ai/code/new?q=…&repo=owner/name&branch=…   (Claude Code; web + phone app universal link)
 * Returns {url, prefilled}. When the encoded text is longer than max, the link opens Claude without text.
 */
export function claudeLink(text, opts = {}) {
  const door = opts.door || 'web';
  const max = opts.max || URL_MAX;
  const q = encodeURIComponent(String(text || ''));
  const fits = q.length > 0 && q.length <= max;
  const withQ = (base, extra = '') => {
    const params = [fits ? 'q=' + q : '', extra].filter(Boolean).join('&');
    return params ? base + (base.includes('?') ? '&' : '?') + params : base;
  };
  if (door === 'code') {
    const extra = [opts.repo ? 'repo=' + encodeURIComponent(opts.repo) : '', opts.repo && opts.branch ? 'branch=' + encodeURIComponent(opts.branch) : ''].filter(Boolean).join('&');
    return { url: withQ('https://claude.ai/code/new', extra), prefilled: fits };
  }
  if (door === 'project') {
    const id = projectId(opts.project);
    if (id) return { url: withQ((opts.app === 'desktop' ? 'claude://claude.ai/project/' : 'https://claude.ai/project/') + id), prefilled: fits };
  }
  if (door === 'desktop' || (door === 'project' && opts.app === 'desktop')) return { url: withQ('claude://claude.ai/new'), prefilled: fits };
  return { url: withQ('https://claude.ai/new'), prefilled: fits };
}

/** Accepts a claude.ai project link or a bare id; returns the id or ''. */
export function projectId(s) {
  const m = String(s || '').trim().match(/(?:claude\.ai\/project\/)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  return m ? m[1].toLowerCase() : '';
}
