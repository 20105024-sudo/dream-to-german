// Ranks, daily chests, coins, shields and gifts. Saved with the learner's progress, so it follows them to every device.
import { day, addDays, daysBetween, pick } from './util.js';
import * as store from './store.js';
import { TIERS } from './emblem.js';

// The database counts in exactly the same way (function rank_all): at most 3000 points a day, plus 30 for each day of the best streak.
const CAP = 3000, PER_DAY = 30;
const active = () => store.allDays().filter((d) => d <= addDays(day(), 1)).map((d) => [d, Math.min(CAP, store.onDay(d).xp)]).filter((x) => x[1] > 0);
export function standing() {
  let xp = 0, run = 0, best = 0, last = null;
  for (const [d, x] of active()) { xp += x; run = last && addDays(last, 1) === d ? run + 1 : 1; best = Math.max(best, run); last = d; }
  const rp = xp + best * PER_DAY, r = g(); return { xp, rp, best, streak: store.streak(), ...rankOf(r.rank || 0, rp - (r.entry || 0)) };
}
/** The rank is the language level: Novice A1 to Legend C2, Titan after C2. Points earned inside it climb five steps, V to I. */
const STEPS = [0, 400, 1000, 2000, 3500];
export function rankOf(t, into) {
  into = Math.max(0, into); let k = STEPS.length - 1; while (k && into < STEPS[k]) k--;
  return { t, k, div: ['V', 'IV', 'III', 'II', 'I'][k], step: t * STEPS.length + k, into, from: STEPS[k], to: STEPS[k + 1] ?? null };
}
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
let units = []; const PASS = (m, lv) => !!m && (m.passed != null ? m.passed === 4 : m.total >= 60 && (lv !== 'A2' || (m.by[0] + m.by[1] + m.by[2] >= 45 && m.by[3] >= 15)));
/** Lessons done in the level the learner is in now. */
export const inLevel = (t) => { const us = units.filter((u) => u.level === LEVELS[t]), set = new Set(finished()); return { done: us.filter((u) => set.has(u.id)).length, all: us.length }; };
/** A level is finished by all its lessons, by its mock exam, or by the level test (the test alone never gives Titan). */
function reached() {
  const set = new Set(finished()), tested = Math.min(5, LEVELS.indexOf(store.get('level')?.level) + 1); let t = tested;
  LEVELS.forEach((lv, i) => { const us = units.filter((u) => u.level === lv); if (PASS(store.get('mock:' + lv), lv)) t = Math.max(t, i + 1); else if (i <= t && us.length && us.every((u) => set.has(u.id))) t = Math.max(t, i + 1); });
  return t;
}
/** Moves the learner into a new rank when a level is finished. A rank is never lost. */
export function promote() { const t = reached(); if (units.length && t > (g().rank || 0)) store.set('game', { rank: t, entry: standing().rp }); }

// --- what the learner owns -----------------------------------------------------------
const g = () => store.get('game') || {};
export const bag = () => ({ coins: g().coins || 0, shields: g().shields || 0, boosts: g().boosts || 0, boost: Math.max(0, (g().boost || 0) - Date.now()), gifts: g().gifts || [], avatar: g().avatar || 'rafi' });
export const PEOPLE = ['rafi', 'mira', 'nusrat', 'jonas', 'lucia', 'osman', 'kwame', 'yilmaz', 'kalle', 'gerda', 'falk', 'ahrens', 'albrecht', 'brandt', 'krueger', 'reimers', 'schmidt'];
const FREE = PEOPLE.slice(0, 4);
export const CATS = ['happy', 'flat', 'smug', 'sleep', 'shock', 'angry', 'love'].map((m) => 'cat' + m);
export const picture = (a) => CATS.includes(a) ? `art/beton-${a.slice(3)}.svg` : `art/${PEOPLE.includes(a) ? a : 'rafi'}-face.svg`;
export const owns = (a) => FREE.includes(a) || bag().gifts.includes('a:' + a);
export const PRICE = { shield: 200, boost: 120, avatar: 150 }, MAX_SHIELDS = 2;
export function buy(what, who) {
  const b = bag(), p = PRICE[what]; if (b.coins < p) return 'poor'; if (what === 'shield' && b.shields >= MAX_SHIELDS) return 'full'; if (what === 'avatar' && owns(who)) return 'owned';
  store.set('game', { coins: b.coins - p, ...(what === 'shield' ? { shields: b.shields + 1 } : what === 'boost' ? { boosts: b.boosts + 1 } : { gifts: [...b.gifts, 'a:' + who] }) }); return 'ok';
}
export function startBoost() { const b = bag(); if (!b.boosts) return false; store.set('game', { boosts: b.boosts - 1, boost: Math.max(Date.now(), g().boost || 0) + 15 * 6e4 }); return true; }
export const wear = (a) => store.set('game', { avatar: a });

// --- chests --------------------------------------------------------------------------
/** Login rewards by day of the seven-day round: points, coins, and something extra. */
export const ROUND = [[10, 10], [10, 15], [15, 20], [15, 20, 'shield'], [20, 25], [25, 30, 'boost'], [50, 100, 'gift']];
/** Which day of the round today is (0 to 6), and whether today's chest is open already. */
export function login() { const open = g().login === day(), s = store.streak(), n = store.onDay(day()).xp ? s : s + 1; return { open, at: (n - 1) % 7 }; }
/** Every chest that can be opened now. */
export function chests() {
  const out = [], l = login(), s = store.settings(), units = g().units || [];
  if (!l.open) out.push({ id: 'login', kind: l.at === 6 ? 2 : 0, en: 'Daily chest', bn: 'প্রতিদিনের সিন্দুক' });
  if (store.onDay(day()).xp >= s.goal && g().goal !== day()) out.push({ id: 'goal', kind: 1, en: 'Daily goal chest', bn: 'আজকের লক্ষ্যের সিন্দুক' });
  for (const u of finished()) if (!units.includes(u)) out.push({ id: 'unit:' + u, kind: 1, en: `Lesson chest ${u.toUpperCase()}`, bn: `পাঠের সিন্দুক ${u.toUpperCase()}` });
  const t = standing().t; for (let i = (g().tier || 0) + 1; i <= t; i++) out.push({ id: 'tier:' + i, kind: 3, en: `${TIERS[i][0]} chest`, bn: `${TIERS[i][1]} সিন্দুক` });
  return out;
}
let finished = () => []; export const lessons = (us, f) => { units = us; finished = f; };
/** Opens a chest and returns what was inside, or null when it is not there any more. */
export function open(id, words) {
  if (!chests().some((c) => c.id === id)) return null;
  const b = bag(), won = [], [kind, key] = id.split(':'), chance = (p) => Math.random() < p, up = {};
  let xp, coins, extra = [];
  if (kind === 'login') { const r = ROUND[login().at]; [xp, coins] = r; if (r[2]) extra.push(r[2]); up.login = day(); }
  if (kind === 'goal') { xp = 20; coins = 20 + Math.floor(Math.random() * 31); if (chance(.25)) extra.push('boost'); up.goal = day(); }
  if (kind === 'unit') { xp = 30; coins = 60; if (chance(.4)) extra.push('gift'); up.units = [...(g().units || []), key]; }
  if (kind === 'tier') { xp = 50; coins = 200; extra = ['shield', 'gift']; up.tier = +key; }
  for (const e of extra) {
    if (e === 'shield') { if ((up.shields ?? b.shields) < MAX_SHIELDS) { up.shields = b.shields + 1; won.push({ e }); } else coins += 50; }
    if (e === 'boost') { up.boosts = b.boosts + 1; won.push({ e }); }
    if (e === 'gift') { const left = [...words.map((w) => 'w:' + w.id), ...CATS.map((a) => 'a:' + a)].filter((x) => !b.gifts.includes(x)); if (left.length) { const [x] = pick(left, 1); up.gifts = [...b.gifts, x]; won.push({ e, x }); } else coins += 150; }
  }
  store.set('game', { ...up, coins: b.coins + coins }); store.bump({ xp, plain: true });
  return [{ e: 'xp', n: xp }, { e: 'coins', n: coins }, ...won];
}

// --- streak shield ---------------------------------------------------------------------
/** A missed day costs one shield instead of the streak. Returns how many days were saved. */
export function heal() {
  const b = bag(), today = day(), last = store.allDays().filter((d) => d < today && store.onDay(d).xp > 0).at(-1); if (!last || !b.shields) return 0;
  const n = daysBetween(last, today) - 1; if (n < 1 || n > b.shields) return 0;
  for (let i = 1; i <= n; i++) store.bump({ xp: 1, plain: true, on: addDays(last, i) });
  store.set('game', { shields: b.shields - n }); return n;
}
/** Steps climbed since the last celebration, or null. */
export function climbed() { promote(); const s = standing(), seen = g().seen ?? 0; if (s.step <= seen) return null; store.set('game', { seen: s.step }); return { from: seen, to: s }; }
