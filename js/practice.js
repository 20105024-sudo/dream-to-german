// Review cards and the practice hub.
import { html, $, $$, shuffle, pick, compare, numToDe, day } from './util.js';
import * as store from './store.js';
import * as srs from './srs.js';
import * as audio from './audio.js';
import { data, T, B, tr, meaning, sayAs, sayBtn, word, full, umlauts, bindKeys, toast } from './ui.js';
import { quiz, result } from './quiz.js';
import { lineView, playAll } from './app.js';

const GAMES = {
  kein: ['kein or nicht?', 'kein না nicht?', 'Say no in German, with the reason each time', 'gerda-happy'],
  artikel: ['der, die or das?', 'der, die না das?', 'Article sprint: tap the right one, fast', 'mira-think'], diktat: ['Dictation', 'শুনে লেখা', 'Hear a sentence and write it down', 'krueger-neutral'], satz: ['Build a sentence', 'বাক্য গড়ুন', 'Put the sentence together', 'jonas-helmet'],
  hoeren: ['What does it mean?', 'অর্থ কী?', 'Understand it by ear, no text', 'nusrat-happy'], zahlen: ['Hear the number', 'সংখ্যা শুনুন', 'Prices, years and phone numbers at speed', 'yilmaz-happy'], sprechen: ['Speak aloud', 'জোরে বলুন', 'Say it, the microphone checks it', 'rafi-laugh'],
  shadow: ['Listen and repeat', 'শুনুন আর বলুন', 'Hear a line of a story, then say it yourself', 'kwame-happy'], schreiben: ['Write the word', 'শব্দটা লিখুন', 'Write the German word from memory', 'schmidt-neutral'],
};
const TOOLS = [['alphabet', 'Alphabet & sounds', '31 letters and 22 sound rules, all spoken'], ['numbers', 'Number machine', 'Any number to 999 billion, built up in colour'], ['maths', 'Maths & statics aloud', 'From 3 + 4 to σ = F / A'], ['long', 'Long word crane', 'Take giant words apart, from Handschuh to 63 letters'], ['prefix', 'Prefix machine', 'One verb, many meanings: ziehen, anziehen, umziehen']];
const marked = (k) => store.set('day:' + day(), { [k]: 1 });

/** Lessons the learner has opened, or the first one. */
async function mine() {
  const c = await data('course'), ready = [...c.units, ...(c.special || [])].filter((u) => u.ready); const open = ready.filter((u) => store.get('u:' + u.id)); const us = await Promise.all((open.length ? open : ready.slice(0, 1)).map((u) => data('units/' + u.id)));
  const lines = us.flatMap((u) => u.story.flatMap((e) => e.lines)).filter((l) => { const n = l.de.split(' ').length; return n >= 3 && n <= 10; });
  return { c, us, vocab: us.flatMap((u) => u.vocab), chunks: us.flatMap((u) => u.chunks || []), lines };
}
export async function practice([game]) {
  if (game && GAMES[game]) return play(game);
  const due = store.due().length;
  return html`<div class="head"><h1 tabindex="-1">${T('Practise', 'অনুশীলন')}</h1></div>
  <a class="card row between" href="#/review" style="display:flex;margin-bottom:22px"><div><h2>${T('Review your cards', 'কার্ড ঝালাই')}</h2><p class="mute" style="margin:4px 0 0">${due ? `${due} due now. Do these first, every day.` : 'Nothing due. The next cards come back just before you would forget them.'}</p></div><span class="big num">${due}</span></a>
  <h2 style="margin-bottom:12px">${T('Training games', 'খেলে খেলে শিখুন')}</h2><div class="grid">${Object.entries(GAMES).map(([k, [t, bn, d, p]]) => html`<a class="card row" style="display:flex;flex-wrap:nowrap" href="#/practice/${k}"><img src="art/${p}.svg" alt="" width="56" height="84" loading="lazy"><div><h3>${T(t, bn)}</h3><p class="small mute" style="margin:4px 0 0">${d}</p></div></a>`)}</div>
  <h2 style="margin:28px 0 12px">${T('Tools', 'টুল')}</h2><div class="grid">${TOOLS.map(([k, t, d]) => html`<a class="card" href="#/tools/${k}"><h3>${t}</h3><p class="small mute" style="margin:4px 0 0">${d}</p></a>`)}<a class="card" href="#/partners"><h3>Speak with real people</h3><p class="small mute" style="margin:4px 0 0">Free apps, servers and conversation groups</p></a></div>`;
}
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// These numbers are recorded; tools/build.py reads the same list from content/numbers.json.
async function numberQs() {
  const nums = await data('numbers'), out = []; const add = (txt, a, label) => out.push({ t: 'type', label, ask: 'Write it in digits.', say: txt, a, sol: false });
  for (const n of pick(nums.small.filter((x) => x > 20), 5)) add(numToDe(n), [String(n)], 'Zahl');
  for (const p of pick(nums.prices, 3)) add(p.de, [p.n, p.n.replace(',', '.')], 'Preis in Euro'); for (const y of pick(nums.years, 2)) add(y.de, [y.n], 'Jahr'); for (const y of pick(nums.phones, 2)) add(y.de, [y.n, y.n.replace(/ /g, '')], 'Telefonnummer'); return shuffle(out);
}
async function play(g) {
  const [title, tbn, desc] = GAMES[g], m = await mine(), sub = html`<a class="back" href="#/practice">← Practise</a><h1 tabindex="-1">${T(title, tbn)}</h1><p class="mute">${desc}</p>`;
  if (g === 'shadow') { const eps = m.us.flatMap((u) => u.story.map((e) => ({ ...e, u }))); return { html: html`${sub}<label class="f" style="max-width:420px">Story<select data-e>${eps.map((e, i) => html`<option value="${i}">${e.u.number}. ${e.title.de}</option>`)}</select></label><div class="row" style="margin:14px 0"><button class="btn go" data-go>Start</button><button class="btn sm" data-tr>Show translation</button></div><div data-lines class="hide-tr"></div>`,
    mount(el) { const box = $('[data-lines]', el), s = $('[data-e]', el), b = $('[data-go]', el); let stop = () => {}, on = false; const draw = () => { stop(); on = false; b.textContent = 'Start'; box.innerHTML = html`${eps[+s.value].lines.map((l, i) => lineView(l, m.c, i))}`.s; }; s.value = eps.length - 1; draw(); s.addEventListener('change', draw); $('[data-tr]', el).addEventListener('click', () => box.classList.toggle('hide-tr'));
      b.addEventListener('click', () => { if (on) { stop(); on = false; b.textContent = 'Start'; return; } on = true; b.textContent = 'Stop'; stop = playAll(box, eps[+s.value].lines, m.c, { shadow: true, end: () => { on = false; b.textContent = 'Once more'; marked('shadow'); store.bump({ xp: 15 }); toast('Well done! Do it again without looking at the text.'); } }); }); return () => stop(); } }; }
  const sentences = [...m.chunks.map((x) => ({ ...x, voice: 'thorsten' })), ...m.lines.map((l) => ({ ...l, voice: m.c.voices[l.speaker] || 'thorsten' }))];
  const others = (v) => shuffle(m.vocab.filter((x) => x.id !== v.id && x.en !== v.en)).sort((a, b) => (b.pos === v.pos) - (a.pos === v.pos)).slice(0, 3);
  const weak = (vs) => shuffle(vs).sort((a, b) => (store.card(a.id)?.s ?? 99) - (store.card(b.id)?.s ?? 99));
  const kein = g === 'kein' ? (await data('test')).kein : [];
  const make = {
    kein: () => pick(kein, 10).map((x) => ({ t: 'choice', label: 'Which word is missing?', ask: x.q, askLang: 'de', bn: store.settings().help === 'en' ? '' : x.bn, options: ['nicht', 'kein', 'keine', 'keinen'], a: x.a, reveal: x.q.replace('___', x.a), why: `${x.w} (${x.en})` })),
    artikel: () => pick(m.vocab.filter((v) => ['der', 'die', 'das'].includes(v.article)), 15).map((v) => ({ t: 'choice', cls: 'three', label: meaning(v), ask: `___ ${v.de}`, askLang: 'de', options: ['der', 'die', 'das'], a: v.article, reveal: full(v) })),
    diktat: () => pick(sentences.filter((s) => s.de.split(' ').length <= 8), 8).map((s) => ({ t: 'type', label: 'Listen and write.', ask: '', say: s.de, voice: s.voice, a: [s.de], why: meaning(s) })),
    satz: () => pick(sentences.filter((s) => { const n = s.de.split(' ').length; return n >= 3 && n <= 8 && !/[,;:…]|[.!?] /.test(s.de); }), 10).map((s) => ({ t: 'order', ask: meaning(s), label: 'Build this sentence.', words: s.de.replace(/[.!?]$/, '').split(' '), a: s.de })),
    hoeren: () => pick(m.vocab, 12).map((v) => ({ t: 'choice', label: 'What do you hear?', ask: '', say: full(v), options: shuffle([v, ...others(v)].map(meaning)), a: meaning(v), reveal: full(v) })),
    schreiben: () => weak(m.vocab.filter((v) => !/^\d/.test(v.emoji || ''))).slice(0, 30).sort(() => Math.random() - 0.5).slice(0, 10).map((v) => ({ t: 'type', label: v.article ? 'With der, die or das' : 'In German', ask: `${v.emoji || ''} ${meaning(v)}`, a: [full(v)] })),
    sprechen: () => pick(sentences.filter((s) => s.de.split(' ').length <= 9), 10).map((s) => ({ t: 'speak', ask: '', text: s.de, en: s.en, bn: s.bn, say: undefined, sayBn: undefined, voice: s.voice })),
  };
  const qs = g === 'zahlen' ? await numberQs() : make[g]();
  return { html: html`${sub}<div data-q></div>`, mount(el) { const box = $('[data-q]', el); return quiz(box, qs, { onDone: (r) => { marked(g); box.innerHTML = result(r, html`<button class="btn go" data-again>Once more</button><a class="btn" href="#/practice">Something else</a>`).s; $('[data-again]', box).addEventListener('click', () => dispatchEvent(new HashChangeEvent('hashchange'))); } }); } };
}

/** Spaced repetition. New cards are flipped; stronger ones must be written or heard. */
export async function reviewPage() {
  const all = new Map((await data('words')).map((v) => [v.id, v])); const queue = store.due().filter((id) => all.has(id)).slice(0, 60); const total = queue.length;
  if (!total) { const next = Object.values(store.cards()).map((c) => Date.parse(c.due)).sort((a, b) => a - b)[0]; return html`<a class="back" href="#/practice">← Practise</a><h1 tabindex="-1">${T('Review cards', 'ঝালাই কার্ড')}</h1><div class="empty"><img src="art/beton-sleep.svg" alt="Beton asleep" height="150"><p>${next ? `Nothing to review. The next card comes ${new Date(next).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'You have no cards yet. Learn your first set of words and they appear here.'}</p><a class="btn go" href="${next ? '#/course' : '#/unit/a1-01/words'}">${next ? 'Go on with the lesson' : 'Learn the first words'}</a></div>`; }
  return { html: html`<a class="back" href="#/practice">← Practise</a><h1 tabindex="-1" class="sr">Review cards</h1><div data-c></div>`, mount(el) { document.body.classList.add('focus'); const box = $('[data-c]', el); let n = 0, good = 0, seen = new Set(); 
    const answer = (id, r) => { store.review(id, r); if (!seen.has(id)) { seen.add(id); n++; if (r > 1) good++; } if (r === 1) queue.splice(Math.min(queue.length, 4), 0, id); step(); };
    const rates = (id, max = 4) => { const c = store.card(id); return html`<div class="rates">${[[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].filter((x) => x[0] <= max).map(([r, t]) => { const d = srs.rate(c, r).days; return html`<button class="btn ${r === 3 ? 'go' : ''}" data-r="${r}">${t}<small ${r === 3 ? 'style="color:inherit"' : ''}>${d ? d < 31 ? d + ' d' : d < 365 ? Math.round(d / 30) + ' mo' : (d / 365).toFixed(1) + ' y' : 'soon'}</small></button>`; })}</div>`; };
    const wire = (id) => { $$('[data-r]', box).forEach((b) => b.addEventListener('click', () => answer(id, +b.dataset.r))); };
    const backSide = (v) => html`<div class="w">${word(v)}</div>${sayAs(v)}<div>${tr(v)}</div>${v.plural ? html`<div class="small mute" lang="de">${v.plural}</div>` : ''}<div class="row" style="justify-content:center">${sayBtn(full(v))}${sayBtn(full(v), 'thorsten', true)}</div>${v.example ? html`<div class="row" style="justify-content:center;flex-wrap:nowrap"><span lang="de">${v.example.de}</span>${sayBtn(v.example.de, 'kerstin')}</div>` : ''}`;
    const step = () => { audio.stop(); if (!queue.length) { document.body.classList.remove('focus'); box.innerHTML = result({ right: good, total: n }, html`${store.due().length ? html`<button class="btn go" data-more>More cards</button>` : ''}<a class="btn" href="#/">Back to today</a>`).s; $('[data-more]', box)?.addEventListener('click', () => dispatchEvent(new HashChangeEvent('hashchange'))); return; }
      const id = queue.shift(), v = all.get(id), c = store.card(id); const bar = html`<div class="row between"><span class="mute num">${n} / ${total}</span></div><div class="bar"><i style="width:${n / total * 100}%"></i></div>`; const mode = c.s < 4 ? 'flip' : c.reps % 3 === 0 && !v.emoji?.match(/^\d/) ? 'hear' : 'write';
      if (mode === 'write') { box.innerHTML = html`<div class="q pop">${bar}<div class="card word flip"><div style="font-size:3rem;line-height:1.1">${v.emoji || ''}</div><div style="font-size:1.3rem">${tr(v)}</div><form class="stack" style="width:100%"><label class="sr" for="r">German</label><input id="r" type="text" lang="de" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="${v.article ? 'with der, die or das' : 'Type it in German'}"><div class="row between">${umlauts()}<button class="btn go">Check</button></div></form></div><div data-o></div></div>`.s;
        const i = $('input', box); bindKeys(box, i); i.focus({ preventScroll: true }); $('form', box).addEventListener('submit', (e) => { e.preventDefault(); const typed = i.value.trim(), res = compare(typed, [full(v)]), ok = res === 'ok' || res === 'case'; const near = !ok && v.article && compare(typed.replace(/^(der|die|das) /i, ''), v.de) !== 'no';
          $('.card', box).innerHTML = html`<p class="${ok ? '' : 'err'}"><b>${ok ? 'Right!' : near ? 'The word is right. Check the article.' : 'Not yet.'}</b> ${typed && !ok ? html`<s lang="de">${typed}</s>` : ''}</p>${backSide(v)}`.s; $('[data-o]', box).innerHTML = ok ? rates(id).s : html`<button class="btn go" style="width:100%" data-r="1">Next</button><button class="link" data-r="2">It was only a typing slip</button>`.s; wire(id); audio.say(full(v)); $('[data-r="3"],[data-r="1"]', $('[data-o]', box))?.focus({ preventScroll: true }); if (ok) $('[data-r="3"]', box).focus({ preventScroll: true }); }); return; }
      box.innerHTML = html`<div class="q pop">${bar}<div class="card word flip">${mode === 'hear' ? html`<p class="mute">Listen. What does it mean?</p><div class="row">${sayBtn(full(v))}${sayBtn(full(v), 'thorsten', true)}</div>` : html`<div class="w">${word(v)}</div>${sayBtn(full(v))}`}</div><div data-o><button class="btn go" style="width:100%" data-show>Show the answer</button></div></div>`.s; audio.say(full(v));
      const sh = $('[data-show]', box); sh.focus({ preventScroll: true }); sh.addEventListener('click', () => { $('.card', box).innerHTML = html`${v.emoji ? html`<div style="font-size:3rem;line-height:1.1">${v.emoji}</div>` : ''}${backSide(v)}`.s; $('[data-o]', box).innerHTML = rates(id).s; wire(id); $('[data-r="3"]', box).focus({ preventScroll: true }); }); };
    const keys = (e) => { if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey) return; $(`[data-r="${e.key}"]`, box)?.click(); }; addEventListener('keydown', keys); step(); return () => { removeEventListener('keydown', keys); document.body.classList.remove('focus'); }; } };
}
