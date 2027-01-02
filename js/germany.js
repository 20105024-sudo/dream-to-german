// The way to a master's degree in Germany, step by step. Facts come from the official pages linked in each step.
import { html, $$ } from './util.js';
import * as store from './store.js';
import { T, B } from './ui.js';
const EMB = 'https://dhaka.diplo.de/bd-en/service/2685884-2685884', FAC = 'https://www.bauing.tu-darmstadt.de/studium_bau_umwelt/international/information_for_international_students_1/index.en.jsp', TU = 'https://www.tu-darmstadt.de/studieren/studieninteressierte/internationale_studieninteressierte/bewerbung_und_zulassung_international/index.en.jsp';
const STEPS = [
  ['Choose your programme', 'প্রোগ্রাম বাছুন', [
    ['choose', 'Pick two or three programmes, not only one', 'একটা নয়, দুই-তিনটা প্রোগ্রাম বাছুন'],
    ['fit', 'Compare your courses with what the programme asks for. TU Darmstadt’s civil engineering faculty has a form for this, the Competence Statement', 'আপনার পড়া কোর্সের সঙ্গে প্রোগ্রামের চাহিদা মেলান। TU Darmstadt-এর ফর্মের নাম Competence Statement']],
    [['Civil engineering at TU Darmstadt', FAC]]],
  ['Reach the language level', 'ভাষার লেভেল অর্জন করুন', [
    ['english', 'English certificate. TU Darmstadt’s civil engineering master’s asks for C1', 'ইংরেজির সার্টিফিকেট। TU Darmstadt-এর সিভিল মাস্টার্সে C1 লাগে'],
    ['german', 'German certificate. The faculty strongly recommends B1 to B2 when you apply, and expects C1 by the start of the third semester', 'জার্মান সার্টিফিকেট। আবেদনের সময় B1 থেকে B2 জোর দিয়ে বলা হয়, তৃতীয় সেমিস্টারের শুরুতে C1 আশা করা হয়']],
    [['My exam and plan', '#/exam'], ['Find my level', '#/test']]],
  ['Collect your documents', 'কাগজপত্র জোগাড় করুন', [
    ['school', 'HSC certificate and mark sheets', 'HSC সার্টিফিকেট ও মার্কশিট'],
    ['degree', 'Bachelor’s certificate and transcripts. In the last semester, a letter that you will graduate', 'ব্যাচেলর সার্টিফিকেট ও ট্রান্সক্রিপ্ট। শেষ সেমিস্টারে থাকলে পাস করতে যাচ্ছেন, এমন চিঠি'],
    ['translate', 'Certified translation into German or English of everything in Bangla', 'বাংলা সব কাগজের সার্টিফায়েড জার্মান বা ইংরেজি অনুবাদ'],
    ['letter', 'CV without gaps and a motivation letter in your own words', 'ফাঁকবিহীন CV আর নিজের ভাষায় মোটিভেশন লেটার'],
    ['passport', 'Passport, not older than 10 years, with two empty pages', 'পাসপোর্ট, ১০ বছরের কম পুরোনো, দুই পাতা খালি']],
    [['Papers for TU Darmstadt', TU]]],
  ['Apply to the university', 'বিশ্ববিদ্যালয়ে আবেদন', [
    ['dates', 'Check the deadline. The civil engineering faculty expects 1 March to 31 August for the winter semester. Apply early: the visa comes after the admission', 'ডেডলাইন দেখুন। সিভিল অনুষদ শীতকালীন সেমিস্টারের জন্য ১ মার্চ থেকে ৩১ আগস্ট ধরছে। আগে আবেদন করুন: ভর্তির পরেই ভিসা'],
    ['tucan', 'TU Darmstadt: fill in the TUCaN portal. For most master’s programmes you must also post the printed cover sheet and copies', 'TU Darmstadt: TUCaN পোর্টাল পূরণ করুন। বেশির ভাগ মাস্টার্সে প্রিন্ট করা কভার শিট ও কপি ডাকেও পাঠাতে হয়'],
    ['admission', 'Receive the admission letter (Zulassungsbescheid)', 'ভর্তির চিঠি (Zulassungsbescheid) পান']],
    [['How to apply at TU Darmstadt', TU]]],
  ['Show that you can pay', 'টাকার প্রমাণ', [
    ['money', 'Blocked account with at least 11,904 euros (992 euros a month), or a scholarship, or a sponsor’s formal declaration', 'ব্লকড অ্যাকাউন্টে কমপক্ষে ১১,৯০৪ ইউরো (মাসে ৯৯২ ইউরো), অথবা স্কলারশিপ, অথবা স্পনসরের আনুষ্ঠানিক ঘোষণা'],
    ['insurance', 'Travel health insurance for at least the first 3 months', 'কমপক্ষে প্রথম ৩ মাসের ট্রাভেল হেলথ ইনস্যুরেন্স']],
    [['Embassy: money and insurance', EMB]]],
  ['Get the visa in Dhaka', 'ঢাকায় ভিসা নিন', [
    ['portal', 'With the admission letter, register on the Consular Services Portal and upload everything. The old waiting list is closed', 'ভর্তির চিঠি হাতে পেয়ে Consular Services Portal-এ রেজিস্টার করে সব আপলোড করুন। পুরোনো ওয়েটিং লিস্ট বন্ধ'],
    ['vfs', 'After the first online check, book the VFS appointment. Bring originals; fingerprints and the fee are done there', 'অনলাইন যাচাইয়ের পর VFS অ্যাপয়েন্টমেন্ট নিন। মূল কাগজ আনুন; আঙুলের ছাপ আর ফি সেখানেই'],
    ['interview', 'Be ready for an interview: why this programme, why Germany, how you pay', 'ইন্টারভিউর জন্য তৈরি থাকুন: কেন এই প্রোগ্রাম, কেন জার্মানি, খরচ কীভাবে চলবে'],
    ['wait', 'Plan about 4 weeks for the decision after the appointment. Waiting for the appointment can take much longer', 'অ্যাপয়েন্টমেন্টের পর সিদ্ধান্তে প্রায় ৪ সপ্তাহ ধরুন। অ্যাপয়েন্টমেন্ট পেতে অনেক বেশি সময় লাগতে পারে']],
    [['Student visa, Embassy Dhaka', EMB], ['Consular Services Portal', 'https://digital.diplo.de/studium']]],
  ['Arrive and settle in', 'পৌঁছে গুছিয়ে নিন', [
    ['room', 'Look for a room months ahead. Never pay before you have a contract', 'কয়েক মাস আগে থেকে ঘর খুঁজুন। চুক্তির আগে কখনো টাকা দেবেন না'],
    ['register', 'Register your address at the Bürgeramt (Anmeldung)', 'Bürgeramt-এ ঠিকানা রেজিস্টার করুন (Anmeldung)'],
    ['enrol', 'Enrol at the university, get student health insurance, open a bank account', 'বিশ্ববিদ্যালয়ে এনরোল, স্টুডেন্ট হেলথ ইনস্যুরেন্স, ব্যাংক অ্যাকাউন্ট'],
    ['permit', 'Apply for the residence permit before the visa ends', 'ভিসা শেষ হওয়ার আগে রেসিডেন্স পারমিটের আবেদন করুন']],
    [['German for the office and the flat: lesson 1 of A2', '#/unit/a2-13']]],
];
const ALL = STEPS.flatMap((s) => s[2].map((x) => x[0]));
export function germany() {
  const st = store.get('germany') || {}, n = () => ALL.filter((k) => st[k]).length;
  return { html: html`<a class="back" href="#/">← ${B('Today', 'আজ')}</a><h1 tabindex="-1">${T('Your way to Germany', 'জার্মানি যাওয়ার পথ')}</h1><p class="mute">${T('For a master’s degree, applying from Bangladesh. Tick what is done; it is saved with your progress.', 'বাংলাদেশ থেকে মাস্টার্সের জন্য। যা হয়ে গেছে তাতে টিক দিন; আপনার অগ্রগতির সঙ্গে জমা থাকবে।')}</p>
    <div class="row between"><b class="num" data-n></b></div><div class="bar" style="margin:8px 0 18px"><i data-b></i></div>
    <ol class="start">${STEPS.map(([en, bn, items, links], i) => html`<li><section class="card"><h2>${i + 1}. ${T(en, bn)}</h2><div class="stack" style="gap:8px;margin:12px 0">${items.map(([k, e, b]) => html`<button class="opt ${st[k] ? 'ok' : ''}" role="checkbox" aria-checked="${!!st[k]}" data-c="${k}" style="display:flex;gap:12px;text-align:left"><span class="tick ${st[k] ? 'y' : ''}" aria-hidden="true">${st[k] ? '✓' : ''}</span><span style="flex:1;min-width:0">${T(e, b)}</span></button>`)}</div>${links.map(([t, h]) => html`<a class="small" style="margin-right:16px" href="${h}" ${h[0] === '#' ? '' : html`target="_blank" rel="noopener"`}>${t}</a>`)}</section></li>`)}</ol>
    <p class="small mute" style="margin-top:16px">${T('Checked on 2 January 2027 on the official pages. Rules, dates and amounts change, and only the university and the embassy decide, so open the links before you act.', '২ জানুয়ারি ২০২৭-এ অফিসিয়াল পাতায় যাচাই করা। নিয়ম, তারিখ ও টাকার অঙ্ক বদলায়, সিদ্ধান্ত শুধু বিশ্ববিদ্যালয় ও দূতাবাসের, তাই কাজের আগে লিংকগুলো দেখুন।')}</p>`,
  mount(el) { const draw = () => { el.querySelector('[data-n]').textContent = B(`${n()} of ${ALL.length} done`, `${ALL.length}টার মধ্যে ${n()}টা শেষ`); el.querySelector('[data-b]').style.width = n() / ALL.length * 100 + '%'; }; draw();
    $$('[data-c]', el).forEach((b) => b.addEventListener('click', () => { const k = b.dataset.c; st[k] = st[k] ? 0 : 1; store.set('germany', { [k]: st[k] }); b.classList.toggle('ok', !!st[k]); b.setAttribute('aria-checked', !!st[k]); const t = b.querySelector('.tick'); t.classList.toggle('y', !!st[k]); t.textContent = st[k] ? '✓' : ''; draw(); })); } };
}
