// Small helpers: safe HTML templates, text comparison, dates.
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c]);
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
const put = (v) => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join('') : v === false || v == null ? '' : esc(v);
/** Every value is escaped unless it is itself an html`` result. */
export const html = (p, ...v) => new Raw(p.reduce((a, s, i) => a + s + (i < v.length ? put(v[i]) : ''), ''));
export const $ = (q, el = document) => el.querySelector(q);
export const $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (a, n) => shuffle(a).slice(0, n);
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d + n)); };
export const daysBetween = (a, b) => { const u = (s) => Date.UTC(...s.split('-').map((x, i) => i === 1 ? x - 1 : +x)); return Math.round((u(b) - u(a)) / 864e5); };

/** Very small Markdown: paragraphs, **bold**, *italic*, lists, tables, headings. */
export function md(src) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<i>$2</i>').replace(/`(.+?)`/g, '<code>$1</code>');
  const out = []; const L = String(src ?? '').split('\n'); let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    if (/^\s*\|/.test(l)) {
      const rows = []; while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      const sep = rows[1] && rows[1].every((c) => /^:?-+:?$/.test(c));
      const body = sep ? rows.slice(2) : rows;
      out.push(`<div class="tbl"><table>${sep ? `<thead><tr>${rows[0].map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ol = /^\s*\d/.test(l); const it = [];
      while (i < L.length && /^\s*([-*]|\d+\.)\s+/.test(L[i])) it.push(L[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
      out.push(`<${ol ? 'ol' : 'ul'}>${it.map((x) => `<li>${inline(x)}</li>`).join('')}</${ol ? 'ol' : 'ul'}>`);
    } else if (/^#+\s/.test(l)) { out.push(`<h4>${inline(l.replace(/^#+\s/, ''))}</h4>`); i++; }
    else { const p = []; while (i < L.length && L[i].trim() && !/^\s*(\||[-*]\s|\d+\.\s|#+\s)/.test(L[i])) p.push(L[i++]); if (!p.length) p.push(L[i++]); out.push(`<p>${inline(p.join(' '))}</p>`); }
  }
  return raw(out.join(''));
}

// --- comparing German answers -------------------------------------------------
export const bare = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[.,!?;:„“”"'’‚‘()…–—-]/g, ' ').replace(/\s+/g, ' ').trim();
const plain = (s) => bare(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const noUml = (s) => bare(s).replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
/** 'ok' | 'case' (right, but capital letters differ) | 'umlaut' (dots missing) | 'no' */
export function compare(given, answers) {
  const A = [].concat(answers); const g = String(given).normalize('NFC').trim();
  for (const a of A) if (plain(g) === plain(a)) {
    const strip = (s) => s.replace(/[.,!?;:„“”"'’…–—-]/g, ' ').replace(/\s+/g, ' ').trim();
    const x = strip(g).replace(/ae|oe|ue|ss|[äöüß]/g, '_').split(' '), y = strip(a).replace(/ae|oe|ue|ss|[äöüß]/g, '_').split(' ');
    return x.every((w, i) => i === 0 ? true : w === y[i]) && (x.length > 1 || x[0] === y[0] || /^[a-zäöü]/.test(a)) ? 'ok' : 'case';
  }
  for (const a of A) if (noUml(g) === noUml(a)) return 'umlaut';
  return 'no';
}
/** Which words of the target were heard. Longest common subsequence on words. */
export function heardWords(target, heard) {
  const T = target.split(/\s+/), t = T.map(plain), h = plain(heard).split(' ');
  const m = Array.from({ length: t.length + 1 }, () => Array(h.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--) for (let j = h.length - 1; j >= 0; j--) m[i][j] = t[i] === h[j] ? 1 + m[i + 1][j + 1] : Math.max(m[i + 1][j], m[i][j + 1]);
  const ok = Array(t.length).fill(false); let i = 0, j = 0;
  while (i < t.length && j < h.length) if (t[i] === h[j]) { ok[i] = true; i++; j++; } else if (m[i + 1][j] >= m[i][j + 1]) i++; else j++;
  return T.map((w, k) => ({ w, ok: ok[k] || !t[k] }));
}

/** cyrb53 string hash; tools/build.py has the same function to name audio files. */
export function hash(str) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

// --- numbers ------------------------------------------------------------------
const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
/** Returns the parts of a German number so that the page can colour them. */
export function numParts(n) {
  if (n === 0) return [['one', 'null']];
  const below1000 = (x, end) => {
    const p = []; const h = Math.floor(x / 100), r = x % 100;
    if (h) p.push(['hun', (h === 1 ? 'ein' : ONES[h]) + 'hundert']);
    if (r) {
      if (r < 20) p.push(['one', r === 1 && !end ? 'ein' : ONES[r]]);
      else { const o = r % 10; if (o) { p.push(['one', o === 1 ? 'ein' : ONES[o]]); p.push(['und', 'und']); } p.push(['ten', TENS[Math.floor(r / 10)]]); }
    }
    return p;
  };
  const p = []; const mrd = Math.floor(n / 1e9), mio = Math.floor(n / 1e6) % 1000, t = Math.floor(n / 1000) % 1000, r = n % 1000;
  for (const [x, one, many] of [[mrd, 'Milliarde', 'Milliarden'], [mio, 'Million', 'Millionen']])
    if (x) p.push(...(x === 1 ? [['one', 'eine']] : below1000(x, true)), ['big', ` ${x === 1 ? one : many} `]);
  if (t) p.push(...below1000(t, false), ['tho', 'tausend']);
  if (r) p.push(...below1000(r, true));
  return p;
}
export const numToDe = (n) => numParts(n).map((x) => x[1]).join('').trim();
