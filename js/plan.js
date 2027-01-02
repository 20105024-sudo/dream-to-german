// The study plan: counted back from the learner's own exam date, from today, every time it is shown.
import { html, $, $$, day, addDays, daysBetween } from './util.js';
import * as store from './store.js';
import { T, B } from './ui.js';
// Study hours for one lesson. A1 and A2: two and a half days of three and a half hours; later levels have more in them.
const need = (u) => u.level[0] === 'A' ? 8.75 : 13;
const MOST = 5, LEAST = 1; // hours a day
export const nice = (d, year) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
const bnNum = (x) => String(x).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);

/** units: the course in order; done(id); level and date of the exam. Pure, so it can be tested. */
export function fit(units, done, level, date, today) {
  const last = units.findLastIndex((u) => u.level === level), todo = units.slice(0, last + 1).filter((u) => !done(u.id)), n = todo.length;
  const mocks = todo.filter((u, i) => i < n - 1 && u.level !== todo[i + 1].level).length, days = date ? daysBetween(today, date) : null;
  const training = (d) => Math.min(14, Math.max(Math.min(3, d - 1), Math.round(d * .18))), total = todo.reduce((x, u) => x + need(u), 0), rate = (d) => { const free = d - training(d) - mocks; return !n ? 0 : free > 0 ? total / free : Infinity; };
  let least = 1; while (rate(least) > MOST) least++; const soonest = addDays(today, least);
  if (days !== null && days <= 0) return { state: 'past', n, days, soonest, rows: [] };
  const want = days === null ? 3.5 : rate(days), tight = want > MOST, h = Math.min(MOST, Math.max(LEAST, want));
  let at = 0; const rows = []; todo.forEach((u, i) => { rows.push({ u, from: addDays(today, Math.floor(at)) }); at += need(u) / h; if (todo[i + 1] && todo[i + 1].level !== u.level) { rows.push({ mock: u.level, from: addDays(today, Math.floor(at)) }); at += 1; } });
  return { state: !n ? 'ready' : tight ? 'tight' : days === null ? 'open' : 'ok', n, days, per: n ? total / h / n : 0, hours: n ? Math.min(MOST, Math.round(h * 4) / 4) : 1.5, rows, ends: addDays(today, Math.ceil(at - 1e-9)), soonest, date };
}
export const isUnitDone = (id) => { const s = store.get('u:' + id) || {}; return ['story', 'words', 'sound', 'grammar', 'practice', 'input', 'output'].every((k) => s[k]); };
/** Lessons before the one where the level test placed the learner. They stay open but are not planned. */
export const known = (u) => u.level !== 'BI' && u.number < (store.get('start')?.from || 1);
const settled = (c) => { const skip = new Set(c.units.filter(known).map((u) => u.id)); return (id) => skip.has(id) || isUnitDone(id); };
export const myPlan = (c) => { const s = store.settings(); return fit(c.units, settled(c), s.exam, s.examDate || null, day()); };
export const levels = (c) => [...new Set(c.units.map((u) => u.level))];

// Suggested speeds. Each one only fills in exam and date, so everything stays changeable.
const PACES = [['intensive', 9, 'Intensive', 'দ্রুত'], ['normal', 12, 'Normal', 'স্বাভাবিক']];
export const months = (d, n) => { const [y, m, x] = d.split('-').map(Number), last = new Date(y, m + n, 0).getDate(); return day(new Date(y, m - 1 + n, Math.min(x, last))); };
const says = (p, ex) => { const h = p.hours, per = Math.round(p.per * 10) / 10, dy = (x) => `${x} day${x === 1 ? '' : 's'}`;
  if (p.state === 'past') return T('That date is over. Pick your next exam date and the plan starts from today.', 'তারিখটা পার হয়ে গেছে। পরের পরীক্ষার তারিখ দিন, পরিকল্পনা আজ থেকে শুরু হবে।');
  if (p.state === 'ready') return T(`No ${ex} lesson is left for you. Train with mock exams and your cards, or choose a higher exam.`, `আপনার জন্য ${ex}-এর কোনো পাঠ বাকি নেই। মক পরীক্ষা ও কার্ড চালান, অথবা ওপরের পরীক্ষা বেছে নিন।`);
  if (p.state === 'tight') return T(`That is very soon: ${p.n} lessons in ${dy(p.days)} is more than ${MOST} hours a day. The first date that works is about ${nice(p.soonest, 1)}. You can also choose a lower level.`, `সময় খুব কম: ${bnNum(p.days)} দিনে ${bnNum(p.n)}টা পাঠ মানে দিনে ${bnNum(MOST)} ঘণ্টার বেশি। একটু পরের তারিখ বা নিচের লেভেল বেছে নিন।`);
  const pace = T(`About ${h} hour${h === 1 ? "" : "s"} a day, one lesson every ${dy(per)}. Lessons are done by ${nice(p.ends, 1)}${p.date ? ', then exam training' : ''}.`, `দিনে প্রায় ${bnNum(h)} ঘণ্টা, প্রতি ${bnNum(per)} দিনে একটা পাঠ।${p.date ? ' এরপর পরীক্ষার প্রস্তুতি।' : ''}`);
  return p.state === 'open' ? html`${T('No date yet is fine.', 'তারিখ ঠিক না হলেও চলবে।')} ${pace}` : pace; };

/** The card that asks for exam and date. It saves at once; `changed` redraws whatever depends on it. */
export function dateCard(c, title = T('Your exam and your speed', 'আপনার পরীক্ষা ও গতি')) {
  const s = store.settings(), p = myPlan(c), own = !PACES.some(([k]) => k === s.pace), load = (q) => q.hours && q.days > 0 ? html`<span class="mute">${B(`about ${q.hours} h a day`, `দিনে প্রায় ${bnNum(q.hours)} ঘণ্টা`)}</span>` : '';
  return html`<section class="card" data-datecard><div class="row between"><h2>${title}</h2>${p.days > 0 ? html`<span class="plate num">${B(`${p.days} days left`, `${bnNum(p.days)} দিন বাকি`)}</span>` : ''}</div><p class="small mute" style="margin:6px 0 12px">${T('A rough date is enough. Change it any time and the plan fits itself again. Your progress stays.', 'আনুমানিক তারিখ দিলেই হবে। যেকোনো সময় বদলান, পরিকল্পনা নিজে মিলে যাবে। অগ্রগতি থাকবে।')}</p>
  <div class="paces">${PACES.map(([k, m, en, bn]) => { const on = s.pace === k, q = on ? p : fit(c.units, settled(c), 'B1', months(day(), m), day()); return html`<button type="button" data-pace="${k}" aria-pressed="${on}"><b>${B(en, bn)}</b><span>${B(`A1 to B1 in ${m} months`, `A1 থেকে B1, ${bnNum(m)} মাসে`)}</span>${load(q)}</button>`; })}<button type="button" data-pace="own" aria-pressed="${own}"><b>${B('My own date', 'নিজের তারিখ')}</b><span>${B('Choose exam and date below', 'নিচে পরীক্ষা ও তারিখ দিন')}</span>${own ? load(p) : ''}</button></div>
  <div class="row" style="align-items:flex-end"><label class="f" style="flex:1 1 90px">${B('Exam', 'পরীক্ষা')}<select data-ex>${levels(c).map((l) => html`<option value="${l}">${l}</option>`)}</select></label><label class="f" style="flex:2 1 170px">${B('Date, about', 'তারিখ, আনুমানিক')}<input type="date" data-date min="${addDays(day(), 1)}" value="${s.examDate || ''}"></label>${s.examDate ? html`<button class="btn sm" data-nodate style="min-height:48px">${B('No date yet', 'তারিখ ঠিক হয়নি')}</button>` : ''}</div>
  <p role="status" style="margin:14px 0 0">${says(p, s.exam)}</p>${p.state === 'tight' ? html`<button class="btn go sm" data-soon="${p.soonest}" style="margin-top:12px">${B('Use ' + nice(p.soonest, 1), nice(p.soonest, 1) + ' নিন')}</button>` : ''}</section>`;
}
export function mountDate(el, changed) {
  const box = $('[data-datecard]', el); if (!box) return; const put = (o) => { store.setSettings({ pace: 'own', ...o }); changed(); };
  $$('[data-pace]', box).forEach((b) => b.addEventListener('click', () => { const k = b.dataset.pace, m = PACES.find((x) => x[0] === k)?.[1]; if (m) { if (store.settings().pace !== k) put({ pace: k, exam: 'B1', examDate: months(day(), m) }); } else { $('[data-date]', box).focus(); } }));
  const e = $('[data-ex]', box), d = $('[data-date]', box); e.value = store.settings().exam; e.addEventListener('change', () => put({ exam: e.value }));
  // Typing a year passes through 0002, 0020 …: wait until the field is left or holds a real date.
  const take = () => { if (/^20\d\d-/.test(d.value) && d.value !== store.settings().examDate && d.value > day()) put({ examDate: d.value }); };
  d.addEventListener('change', take); d.addEventListener('blur', () => { if (d.value && d.value <= day()) d.value = store.settings().examDate || ''; });
  $('[data-nodate]', box)?.addEventListener('click', () => put({ examDate: '' })); $('[data-soon]', box)?.addEventListener('click', (x) => put({ examDate: x.currentTarget.dataset.soon }));
}
