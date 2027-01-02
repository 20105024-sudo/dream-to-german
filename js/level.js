// Level test: blocks of six questions that climb or step down until the level is found.
import { html, raw, $, $$, shuffle, pick, day } from './util.js';
import * as store from './store.js';
import * as audio from './audio.js';
import { data, T, B, sayBtn, shield } from './ui.js';
const PASS = 4, PLAYS = 2;
const CAN = {
  A1: ['You can introduce yourself, order, shop and ask simple questions.', 'নিজের পরিচয় দিতে, কেনাকাটা করতে আর সহজ প্রশ্ন করতে পারেন।'],
  A2: ['You can handle everyday life: appointments, flat, work, what happened yesterday.', 'দৈনন্দিন জীবন সামলাতে পারেন: অ্যাপয়েন্টমেন্ট, বাসা, কাজ, গতকালের ঘটনা।'],
  B1: ['You can tell stories, give reasons and manage on your own in Germany.', 'গল্প বলতে, কারণ দিতে আর জার্মানিতে একা চলতে পারেন।'],
  B2: ['You can follow lectures and discussions on many topics and defend your view.', 'নানা বিষয়ের লেকচার ও আলোচনা বুঝতে এবং নিজের মত ধরে রাখতে পারেন।'],
  C1: ['You can study and work in German, and read demanding texts between the lines.', 'জার্মানে পড়াশোনা ও কাজ করতে এবং কঠিন লেখার ভেতরের কথা ধরতে পারেন।'],
  C2: ['You understand almost everything, irony included.', 'প্রায় সবই বোঝেন, বিদ্রূপও।'],
};
/** Which block comes next? done: {index: passed}. null when the level is settled. Pure, so it can be tested. */
export function nextBlock(done, last, n) {
  if (done[last]) return last + 1 < n && done[last + 1] === undefined ? last + 1 : null;
  return last > 0 && done[last - 1] === undefined ? last - 1 : null;
}
export const reached = (done) => Object.keys(done).filter((k) => done[k]).reduce((a, k) => Math.max(a, +k), -1);

export async function test() {
  const d = await data('test'), c = await data('course'), L = d.levels, last = store.get('level');
  const intro = () => html`<a class="back" href="#/">← ${B('Today', 'আজ')}</a><h1 tabindex="-1">${T('Find your level', 'আপনার লেভেল জানুন')}</h1>
    ${last?.on ? html`<p class="plate" style="margin-top:12px">${B('Last result', 'আগের ফল')}: ${last.level || B('before A1', 'A1-এর আগে')} · ${last.on}</p>` : ''}
    <section class="card" style="margin-top:16px"><p>${T('A free test from A1 to C2, about 5 to 15 minutes. It gets harder while you do well and stops when it knows your level. Some questions have sound.', 'A1 থেকে C2 পর্যন্ত ফ্রি টেস্ট, ৫ থেকে ১৫ মিনিট। ভালো করলে কঠিন হয়, লেভেল বুঝে গেলে থেমে যায়। কিছু প্রশ্নে শব্দ আছে।')}</p><p>${T('Please do not guess: “I don’t know” helps you to the right lessons.', 'আন্দাজে উত্তর দেবেন না: “জানি না” চাপলে ঠিক পাঠটা পাবেন।')}</p>
    <h2 style="margin:18px 0 10px">${T('How much German do you know?', 'কতটা জার্মান জানেন?')}</h2><div class="opts">
    <a class="opt" href="#/unit/a1-01/story">${T('Nothing yet. Take me to lesson 1, no test', 'কিছুই না। টেস্ট ছাড়া পাঠ ১-এ নিয়ে যান')}</a>
    <button class="opt" data-from="0">${T('A little: some words and sentences', 'একটু: কিছু শব্দ আর বাক্য')}</button>
    <button class="opt" data-from="2">${T('I can hold a simple conversation', 'সহজ কথাবার্তা চালাতে পারি')}</button>
    <button class="opt" data-from="4">${T('I use German at work or university', 'কাজে বা বিশ্ববিদ্যালয়ে জার্মান ব্যবহার করি')}</button></div></section>`;
  return { html: html`<div data-t>${intro()}</div>`, mount(el) {
    const box = $('[data-t]', el), done = {}, log = []; let at = 0, qs = [], i = 0, right = 0;
    const block = (n) => { at = n; i = 0; right = 0; const x = L[n]; qs = [...pick(x.lang, 4), ...pick(x.read, 1), ...pick(x.hear, 1)]; ask(); };
    const ask = () => { const q = qs[i], n = log.length + 1; let plays = PLAYS; audio.stop(); scrollTo(0, 0);
      box.innerHTML = html`<div class="q pop"><div class="row between"><span class="mute num">${B('Question', 'প্রশ্ন')} ${n}</span><span class="mute">${B('Level now', 'এখনকার ধাপ')} <b>${L[at].id}</b></span></div><div class="bar" aria-hidden="true"><i style="width:${(i / qs.length) * 100}%"></i></div>
        ${q.t ? html`<p class="extext" lang="de">${q.t}</p>` : ''}${q.s ? html`<p class="row"><button class="btn go" data-play>${B('Listen', 'শুনুন')} · ${plays}×</button><span class="small mute">${B('You can hear it twice.', 'দুইবার শুনতে পারবেন।')}</span></p>` : ''}
        <div class="ask" lang="de" tabindex="-1">${q.q}</div><div class="opts">${shuffle(q.o).map((o) => html`<button class="opt" lang="de" data-o="${o}">${o}</button>`)}<button class="opt mute" data-o="">${B('I don’t know', 'জানি না')}</button></div></div>`.s;
      $('.ask', box).focus({ preventScroll: true });
      $('[data-play]', box)?.addEventListener('click', async (e) => { const b = e.currentTarget; if (!plays || b.disabled) return; plays--; b.disabled = true; await audio.say(q.s, { voice: q.v }); b.textContent = `${B('Listen', 'শুনুন')} · ${plays}×`; b.disabled = !plays; });
      $$('[data-o]', box).forEach((b) => b.addEventListener('click', () => { const ok = b.dataset.o === q.o[0]; if (ok) right++; log.push({ q, ok, mine: b.dataset.o, lv: L[at].id }); if (++i < qs.length) ask(); else { done[at] = right >= PASS; const n = nextBlock(done, at, L.length); if (n === null) finish(); else block(n); } })); };
    const finish = () => { audio.stop(); document.body.classList.remove('focus'); const r = reached(done), lv = r < 0 ? null : L[r].id, next = L[Math.min(r + 1, L.length - 1)].id, unit = c.units.find((u) => u.level === next);
      store.set('level', { level: lv, on: day() }); store.bump({ xp: 20 }); scrollTo(0, 0); const wrong = log.filter((x) => !x.ok);
      box.innerHTML = html`<h1 tabindex="-1">${lv ? T(`You have reached ${lv}`, `আপনার লেভেল ${lv}`) : T('You are at the start', 'আপনি একদম শুরুতে')}</h1>
        <section class="card" style="margin-top:16px"><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${lv ? shield(lv) : ''}<div><p style="margin:0">${lv ? T(...CAN[lv]) : T('That is a good place: lesson 1 starts from zero.', 'ভালো জায়গা: পাঠ ১ শূন্য থেকেই শুরু।')}</p></div></div>
        <table style="margin-top:12px">${L.map((x, k) => done[k] === undefined ? '' : html`<tr><td><b>${x.id}</b></td><td class="num">${log.filter((y) => y.lv === x.id && y.ok).length} / 6</td><td class="mute">${done[k] ? B('reached', 'হয়েছে') : B('not yet', 'এখনো না')}</td></tr>`)}</table>
        <p class="small mute" style="margin:12px 0 0">${T('This is a quick estimate of grammar, reading and listening, not a certificate. It does not test writing and speaking.', 'এটা ব্যাকরণ, পড়া ও শোনার দ্রুত অনুমান, সার্টিফিকেট নয়। লেখা ও বলা এতে যাচাই হয় না।')}</p></section>
        <section class="card" style="margin-top:16px"><h2>${lv === 'C2' ? T('Keep it sharp with the C2 lessons', 'C2-এর পাঠ দিয়ে ধার রাখুন') : T(`Your next level is ${next}`, `পরের লেভেল ${next}`)}</h2><p>${T(`Start at lesson ${unit.number}: ${unit.title.en}. All earlier lessons stay open.`, `পাঠ ${unit.number} থেকে শুরু করুন। আগের সব পাঠও খোলা থাকবে।`)}</p><div class="row"><button class="btn go" data-set="${unit.number}">${B(`Start my course at ${next}`, `${next} থেকে কোর্স শুরু`)}</button>${unit.number > 1 ? html`<button class="btn" data-set="1">${B('No, from lesson 1', 'না, পাঠ ১ থেকে')}</button>` : ''}</div></section>
        ${wrong.length ? html`<details class="card" style="margin-top:16px"><summary><b>${B(`See the ${wrong.length} you missed`, `যে ${wrong.length}টা ভুল হয়েছে`)}</b></summary><ul class="list">${wrong.map(({ q, mine }) => html`<li><div>${q.t || q.s ? html`<p class="small" lang="de" style="margin:0 0 6px">${q.t || q.s} ${q.s ? sayBtn(q.s, q.v) : ''}</p>` : ''}<span lang="de">${q.q}</span><br><b lang="de">${q.o[0]}</b>${mine ? html` <s class="mute" lang="de">${mine}</s>` : ''}${q.w ? html`<br><span class="small mute">${q.w}</span>` : ''}</div></li>`)}</ul></details>` : ''}
        <p style="margin-top:16px"><a href="#/mock/${(c.exams.find((x) => x.level === (lv || 'A1')) || c.exams[0]).id}">${B(`Want to be sure? Take the full ${lv || 'A1'} mock exam`, `নিশ্চিত হতে চান? পুরো ${lv || 'A1'} মক পরীক্ষা দিন`)}</a></p>`.s;
      $('h1', box).focus({ preventScroll: true });
      $$('[data-set]', box).forEach((b) => b.addEventListener('click', () => { store.set('start', { from: +b.dataset.set }); location.hash = '#/'; })); };
    $$('[data-from]', box).forEach((b) => b.addEventListener('click', () => { document.body.classList.add('focus'); block(+b.dataset.from); }));
    return () => { audio.stop(); document.body.classList.remove('focus'); }; } };
}
