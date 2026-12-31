// Pieces that several pages share.
import { html, raw, $, $$, esc } from './util.js';
import { settings } from './store.js';
import * as audio from './audio.js';
const cache = {};
/** Loads a JSON file from content/ once. */
export const data = (f) => cache[f] ||= fetch(`content/${f}.json`).then((r) => { if (!r.ok) throw new Error('missing ' + f); return r.json(); }).catch((e) => { delete cache[f]; throw e; });
export const I = {
  say: raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4 4 0 0 0-2-3.5v7a4 4 0 0 0 2-3.5zm-2-7.7v2.1a6 6 0 0 1 0 11.2v2.1a8 8 0 0 0 0-15.4z"/></svg>'),
  slow: raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16c0-5 3.500-8 8-8s7 3 7 7h1.500c.8 0 1.500-.7 1.500-1.500S20.300 12 20 12v-1.500c1.700 0 2.500 1.500 2.500 3S21 17 19 17h-1v2h-3v-2H9v2H6v-2H3v-1z"/></svg>'),
};
/** Help text in English, Bangla or both, as chosen in the settings. */
export function tr(o, cls = '') {
  if (!o) return ''; if (typeof o === 'string') return html`<span class="en ${cls}">${o}</span>`;
  const h = settings().help, en = h !== 'bn' && o.en, bn = h !== 'en' && o.bn;
  return html`${en ? html`<span class="en ${cls}">${o.en}</span>` : ''}${en && bn ? raw('<br>') : ''}${bn ? html`<span class="bn ${cls}" lang="bn">${o.bn}</span>` : (!en && o.en ? html`<span class="en ${cls}">${o.en}</span>` : '')}`;
}
/** Interface text: English first, Bangla under it; follows the help language. */
export const T = (en, bn) => { const h = settings().help; return h === 'bn' && bn ? html`<span lang="bn">${bn}</span>` : h === 'both' && bn ? html`${en}<small class="ub" lang="bn">${bn}</small>` : html`${en}`; };
/** Short interface text for buttons: one language only. */
export const B = (en, bn) => settings().help === 'bn' && bn ? bn : en;
/** A little German on the side, always with its sound. */
export const bit = (de, say) => html`<span class="bit"><span lang="de">${de}</span>${say ? html` <span class="sayas">[${say}]</span>` : ''}</span>`;
export const meaning = (o) => { const h = settings().help; return h === 'bn' ? o.bn || o.en : h === 'en' || !o.bn ? o.en : `${o.en} · ${o.bn}`; };
/** Pronunciation in brackets: Latin and Bangla. */
export function sayAs(o) {
  if (!settings().say || !o.say) return ''; const h = settings().help;
  return html`<span class="sayas">[${h !== 'bn' || !o.sayBn ? o.say : ''}${h === 'both' && o.sayBn ? ' · ' : ''}${h !== 'en' && o.sayBn ? html`<span lang="bn">${o.sayBn}</span>` : ''}]</span>`;
}
export const full = (v) => (v.article ? v.article + ' ' : '') + v.de;
export const word = (v) => html`<span lang="de">${v.article ? html`<span class="${v.article}">${v.article}</span> ` : ''}${v.de}</span>`;
export const sayBtn = (t, voice = 'thorsten', slow = false) => html`<button class="say" type="button" data-say="${t}" data-voice="${voice}" ${slow ? raw('data-slow') : ''} aria-label="${slow ? 'Slowly' : 'Listen'}: ${t}">${slow ? I.slow : I.say}</button>`;
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-say]'); if (!b) return; e.preventDefault();
  $$('.say.on').forEach((x) => x.classList.remove('on')); b.classList.add('on');
  await audio.say(b.dataset.say, { voice: b.dataset.voice, slow: 'slow' in b.dataset }); b.classList.remove('on');
});
export const shield = (l) => html`<span class="shield ${l[0]}">${l}</span>`;
export function toast(t) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); $('#live').textContent = t; setTimeout(() => d.remove(), 3200); }
addEventListener('dtg:novoice', () => { if (!sessionStorage.nv) { sessionStorage.nv = 1; toast('This text has no recording, and your device has no German voice installed.'); } });
/** Tap a word in a sentence to look it up. */
export const tappable = (s) => html`${s.split(/(\s+)/).map((w) => /[\p{L}]/u.test(w) ? html`<span class="wd" data-w="${w}">${w}</span>` : w)}`;
let index;
export async function lookup(w) {
  const all = await data('words');
  if (!index) { index = new Map(); const add = (k, v) => { k = k.toLowerCase(); if (!index.has(k)) index.set(k, v); };
    for (const v of all) if (v.k === 'v') { add(v.de, v); if (v.plural) add(v.plural.replace(/^die /, ''), v); for (const f of (v.forms || '').split(/[ ,]+/)) if (f.length > 3 && !['sich', 'haben'].includes(f)) add(f, v);
      if (v.pos === 'verb' && /en$/.test(v.de)) { const st = v.de.slice(0, -2); for (const e of ['e', 'st', 't', 'est', 'et', 'en']) add(st + e, v); } } }
  const k = w.toLowerCase().replace(/[^\p{L}-]/gu, ''); return index.get(k) || index.get(k.replace(/(en|em|er|es|e|n|s)$/, '')) || null;
}
document.addEventListener('click', async (e) => {
  const s = e.target.closest('.wd'); if (!s) return; e.stopPropagation(); const v = await lookup(s.dataset.w).catch(() => null);
  if (!v) { toast(`"${s.dataset.w.replace(/[^\p{L}-]/gu, '')}" is not in the word list yet.`); return; }
  const box = dialog(html`<div class="word"><div style="font-size:3rem;line-height:1.1">${v.emoji || ''}</div><div class="w">${word(v)}</div>${sayAs(v)}<div>${tr(v)}</div>${v.plural ? html`<div class="small mute">Plural: ${v.plural}</div>` : ''}${v.forms ? html`<div class="small mute">${v.forms}</div>` : ''}<div class="row">${sayBtn(full(v))}${sayBtn(full(v), 'thorsten', true)}</div></div>`);
  addEventListener('hashchange', () => box.close(), { once: true });
}, true);
export function dialog(body, label = 'Close') {
  const d = document.createElement('dialog'); d.innerHTML = html`${body}<div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-x>${label}</button></div>`.s;
  document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }); d.showModal(); return d;
}
export const umlauts = () => html`<div class="keys" aria-label="German letters">${['ä', 'ö', 'ü', 'ß'].map((k) => html`<button type="button" data-k="${k}">${k}</button>`)}</div>`;
export function bindKeys(el, input) { $$('[data-k]', el).forEach((b) => b.addEventListener('click', () => { const s = input.selectionStart ?? input.value.length; let k = b.dataset.k; if (k !== 'ß' && /(^|[.!?]\s)$/.test(input.value.slice(0, s)) && input.tagName === 'TEXTAREA') k = k.toUpperCase(); input.setRangeText(k, s, input.selectionEnd ?? s, 'end'); input.focus(); })); }
export { esc };
