// One question at a time. Wrong answers come back at the end until they are right.
import { html, raw, $, $$, shuffle, compare, heardWords, md } from './util.js';
import { bump } from './store.js';
import { sayBtn, umlauts, bindKeys, tr, sayAs } from './ui.js';
import * as audio from './audio.js';

/** Turns an exercise from the course files into a question. */
export function fromCourse(x) {
  const ask = { ask: x.prompt, bn: x.promptBn, why: x.explain, id: x.id };
  if (x.type === 'mc') return { ...ask, t: 'choice', options: shuffle(x.options), a: x.answer };
  if (x.type === 'tf') return { ...ask, label: 'True or false? Richtig = true, Falsch = false', t: 'choice', options: x.options || ['Richtig', 'Falsch'], a: x.answer };
  if (x.type === 'gap') return { ...ask, t: 'gap', a: [].concat(x.answer) };
  if (x.type === 'order') return { ...ask, t: 'order', words: x.words, a: x.answer };
  if (x.type === 'match') return { ...ask, ask: x.prompt || 'Match the pairs.', t: 'match', pairs: x.pairs };
  if (x.type === 'fix') return { ...ask, t: 'type', label: 'One mistake is hiding here. Write the sentence correctly.', a: [x.answer] };
  if (x.type === 'tr') return { ...ask, t: 'type', label: 'Say it in German.', a: [x.answer] };
  return null;
}
const praise = [['Genau!', 'Exactly!'], ['Richtig!', 'Right!'], ['Super!', 'Great!'], ['Stimmt!', 'That is right!'], ['Sehr gut!', 'Very good!'], ['Perfekt!', 'Perfect!']];

const cheer = () => { const [de, en] = praise[Math.floor(Math.random() * praise.length)]; return html`<b lang="de">${de}</b> <span class="mute">${en}</span>`; };

/** opts: onDone({right,total}), onAnswer(q, firstTryRight), again (default true) */
export function quiz(el, qs, opts = {}) {
  const total = qs.length; let queue = qs.map((q) => ({ q, first: true })), done = 0, right = 0, dead = false;
  if (!total) { el.innerHTML = '<p class="empty">Nothing to practise here yet.</p>'; return () => {}; }
  const next = () => {
    if (dead) return; if (!queue.length) { opts.onDone?.({ right, total }); return; }
    const it = queue.shift(), q = it.q; let answered = false;
    el.innerHTML = html`<div class="q pop"><div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${done / total * 100}%"></i></div>
      ${it.first ? '' : html`<p class="small mute" style="margin:0">Once more</p>`}<div>${q.label ? html`<p class="mute" style="margin:0 0 4px">${q.label}</p>` : ''}
      <div class="ask" ${q.askLang ? raw(`lang="${q.askLang}"`) : ''}>${q.say ? html`<span class="row">${sayBtn(q.say, q.voice)}${sayBtn(q.say, q.voice, true)}<span>${q.ask}</span></span>` : q.t === 'gap' ? '' : q.ask}</div>${q.bn ? html`<div class="bn" lang="bn">${q.bn}</div>` : ''}</div>
      <form class="stack" data-body></form><div data-fb aria-live="polite"></div></div>`.s;
    const body = $('[data-body]', el); body.addEventListener('submit', (e) => e.preventDefault());
    if (q.say && q.auto !== false) audio.say(q.say, { voice: q.voice });
    const finish = (ok, note, solution) => {
      if (answered || dead) return; answered = true;
      if (it.first) { opts.onAnswer?.(q, ok); if (ok) right++; bump({ xp: ok ? 3 : 1 }); }
      if (ok || opts.again === false) done++; else queue.push({ q, first: false });
      const fb = $('[data-fb]', el);
      fb.innerHTML = html`<div class="fb ${ok ? 'ok' : 'no'}"><p>${ok ? cheer() : html`<b>Not yet.</b>`} ${note || ''}</p>${solution ? html`<p class="row"><span lang="de" class="de">${solution}</span>${q.sol !== false ? sayBtn(q.solSay || solution, q.voice) : ''}</p>` : ''}${q.why ? html`<div>${md(q.why)}</div>` : ''}</div><button class="btn go" style="width:100%;margin-top:14px" data-next>Next</button>`.s;
      const n = $('[data-next]', el); n.addEventListener('click', next); n.focus({ preventScroll: true }); fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    KINDS[q.t](body, q, finish);
  };
  next(); return () => { dead = true; audio.stop(); };
}

const KINDS = {
  choice(el, q, finish) {
    el.innerHTML = html`<div class="opts ${q.cls || ''}">${q.options.map((o) => html`<button type="button" class="opt ${q.cls === 'three' ? o : ''}" data-o="${o}">${o}</button>`)}</div>`.s;
    $$('.opt', el).forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.o === q.a; $$('.opt', el).forEach((x) => { x.disabled = true; if (x.dataset.o === q.a) x.classList.add('ok'); }); if (!ok) b.classList.add('no');
      finish(ok, '', q.reveal || (ok ? null : q.a));
    }));
  },
  type(el, q, finish) {
    el.innerHTML = html`<label class="sr" for="ans">Your answer</label><input id="ans" type="text" lang="de" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Type it in German"><div class="row between">${umlauts()}<button class="btn go">Check</button></div>`.s;
    const i = $('input', el); bindKeys(el, i); i.focus({ preventScroll: true });
    el.addEventListener('submit', () => { if (!i.value.trim()) return i.focus(); const r = compare(i.value, q.a); i.disabled = true; $('.btn', el).disabled = true;
      finish(r === 'ok' || r === 'case', r === 'case' ? 'Watch the capital letters: nouns start with one.' : r === 'umlaut' ? 'Only the dots or the ß are missing.' : '', q.a[0]); });
  },
  gap(el, q, finish) {
    const parts = q.ask.split('___'); const n = Math.max(0, parts.length - 1);
    el.innerHTML = html`<p class="ask" lang="de" style="line-height:2.3">${parts.map((p, i) => html`${p}${i < n ? html`<input type="text" aria-label="Gap ${i + 1}" lang="de" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" style="display:inline-block;width:${Math.max(4, (q.a[i] || '').length + 3)}ch;min-height:42px;padding:4px 9px">` : ''}`)}</p><div class="row between">${umlauts()}<button class="btn go">Check</button></div>`.s;
    const ins = $$('input', el); let cur = ins[0]; ins.forEach((i) => i.addEventListener('focus', () => { cur = i; }));
    $$('[data-k]', el).forEach((b) => b.addEventListener('click', () => { cur.setRangeText(b.dataset.k, cur.selectionStart, cur.selectionEnd, 'end'); cur.focus(); })); ins[0]?.focus({ preventScroll: true });
    el.addEventListener('submit', () => { const empty = ins.find((i) => !i.value.trim()); if (empty) return empty.focus();
      const r = ins.map((i, k) => compare(i.value, String(q.a[k]).split('|'))); ins.forEach((i, k) => { i.disabled = true; i.style.borderColor = r[k] === 'ok' || r[k] === 'case' ? 'var(--ok)' : 'var(--no)'; }); $('.btn', el).disabled = true;
      const all = parts.map((p, i) => p + (i < n ? String(q.a[i]).split('|')[0] : '')).join(''); finish(r.every((x) => x === 'ok' || x === 'case'), r.includes('umlaut') ? 'Only the dots or the ß are missing.' : r.includes('case') ? 'Watch the capital letters.' : '', all); });
  },
  order(el, q, finish) {
    const tiles = shuffle(q.words.map((w, i) => ({ w, i }))); let out = [];
    const end = (q.a.match(/[.?!]$/) || [''])[0];
    const draw = () => { el.innerHTML = html`<div class="tiles drop" lang="de">${out.map((t) => html`<button type="button" class="tile" data-i="${t.i}">${t.w}</button>`)}${out.length === tiles.length ? html`<span class="ask" style="align-self:center">${end}</span>` : ''}</div><div class="tiles" lang="de">${tiles.filter((t) => !out.includes(t)).map((t) => html`<button type="button" class="tile" data-i="${t.i}">${t.w}</button>`)}</div><button class="btn go" ${out.length === tiles.length ? '' : raw('disabled')}>Check</button>`.s;
      $$('.tile', el).forEach((b) => b.addEventListener('click', () => { const t = tiles.find((x) => x.i === +b.dataset.i); out = out.includes(t) ? out.filter((x) => x !== t) : [...out, t]; draw(); $(`[data-i="${t.i}"]`, el)?.focus({ preventScroll: true }); })); };
    draw(); el.addEventListener('submit', () => { if (out.length < tiles.length) return; const r = compare(out.map((t) => t.w).join(' '), q.a); $$('button', el).forEach((b) => { b.disabled = true; }); finish(r !== 'no', '', q.a); });
  },
  match(el, q, finish) {
    const L = shuffle(q.pairs), R = shuffle(q.pairs); let sel = null, left = q.pairs.length, slips = 0;
    el.innerHTML = html`<div class="pairs"><div class="opts">${L.map((p) => html`<button type="button" class="opt" lang="de" data-l="${p[0]}">${p[0]}</button>`)}</div><div class="opts">${R.map((p) => html`<button type="button" class="opt" data-r="${p[1]}">${p[1]}</button>`)}</div></div>`.s;
    el.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (!b || b.disabled) return;
      if (!sel || (sel.dataset.l !== undefined) === (b.dataset.l !== undefined)) { sel?.classList.remove('sel'); sel = b; b.classList.add('sel'); if (b.dataset.l) audio.say(b.dataset.l); return; }
      const [l, r] = b.dataset.l !== undefined ? [b, sel] : [sel, b]; const ok = q.pairs.some((p) => String(p[0]) === l.dataset.l && String(p[1]) === r.dataset.r); sel.classList.remove('sel'); sel = null;
      if (ok) { for (const x of [l, r]) { x.disabled = true; x.classList.add('ok'); } if (!--left) finish(slips < 2, slips ? `${slips} slip${slips > 1 ? 's' : ''} on the way.` : ''); }
      else { slips++; for (const x of [l, r]) { x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 600); } } });
  },
  speak(el, q, finish) { speaker(el, q, (ok, note) => finish(ok, note)); },
};

/** Say a sentence aloud: the browser checks the words, or you compare your own recording. */
export function speaker(el, q, done) {
  let url;
  const draw = (msg = '') => { el.innerHTML = html`<div class="stack">${q.show === false ? '' : html`<div><div class="ask de" lang="de">${q.text}</div>${sayAs(q)}<div>${tr(q)}</div></div>`}
    <div class="row">${q.exam ? '' : html`${sayBtn(q.text, q.voice)}${sayBtn(q.text, q.voice, true)}`}${audio.canHear && !q.exam && !q.free ? html`<button type="button" class="btn go" data-hear>Speak now</button>` : ''}${audio.canRecord ? html`<button type="button" class="btn" data-rec>Record me</button>` : ''}${q.exam ? '' : raw('<button type="button" class="link" data-skip>I said it aloud</button>')}</div><div data-out aria-live="polite">${msg}</div></div>`.s;
    $('[data-hear]', el)?.addEventListener('click', async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Listening …';
      try { const got = await audio.hear(); if (!got.length) { draw('I did not hear anything. Go a little closer to the microphone.'); return; }
        const best = got.map((g) => ({ g, w: heardWords(q.text, g) })).sort((a, z) => z.w.filter((x) => x.ok).length - a.w.filter((x) => x.ok).length)[0], n = best.w.filter((x) => x.ok).length, ok = n / best.w.length >= 0.75;
        draw(html`<p class="heard ask" lang="de">${best.w.map((x) => html`<span class="${x.ok ? 'y' : 'n'}">${x.w}</span> `)}</p><p class="mute">Understood: „${best.g}“</p>${ok ? html`<button type="button" class="btn go" data-ok>Next</button>` : html`<p>${n} of ${best.w.length} words were clear. Listen slowly, then try again.</p>`}`);
        $('[data-ok]', el)?.addEventListener('click', () => done(true, 'A German speaker would understand you.'));
      } catch (x) { draw(x.message === 'not-allowed' ? 'The microphone is blocked. Allow it in the browser’s site settings.' : 'Speech checking does not work in this browser right now. Record yourself and compare instead.'); } });
    let stop; $('[data-rec]', el)?.addEventListener('click', async (e) => { const b = e.currentTarget;
      if (stop) { url && URL.revokeObjectURL(url); url = await stop(); stop = null; b.textContent = 'Record again'; $('[data-out]', el).innerHTML = `<p>Your recording:</p><audio controls src="${url}" style="width:100%"></audio>`; return; }
      try { stop = await audio.record(); b.textContent = 'Stop'; } catch { draw('The microphone is blocked. Allow it in the browser’s site settings.'); } });
    $('[data-skip]', el)?.addEventListener('click', () => done(true, 'Good. Loud practice counts most.'));
  };
  draw();
}
export const result = ({ right, total }, links) => html`<div class="q pop" style="text-align:center"><div style="height:170px"><img src="art/beton-${right / total >= 0.9 ? 'love' : right / total >= 0.6 ? 'happy' : 'flat'}.svg" alt="Beton the cat" height="170"></div><h2>${right} of ${total} right first time</h2><p class="mute">${right / total >= 0.9 ? 'Beton is impressed. He will deny it.' : right / total >= 0.6 ? 'Solid as concrete. The missed ones came back until you had them.' : 'Concrete needs time to harden. Do this one again tomorrow.'}</p><div class="row" style="justify-content:center">${links}</div></div>`;
