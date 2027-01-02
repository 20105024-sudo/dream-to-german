// Accounts and progress. Everything is saved on the device first, then synced to
// Supabase when signed in, so the site also works offline and without an account.
import { day, addDays } from './util.js';
import * as srs from './srs.js';
const URL_ = 'https://qvmtdbptovyhfvavtvdr.supabase.co';
// Public browser key: it only identifies the project. Row level security in the database protects each person's data.
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF2bXRkYnB0b3Z5aGZ2YXZ0dmRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3NDA0MDcsImV4cCI6MjExNDMxNjQwN30.jCdmDLQQvAxFhH_6v0jxX_PAD73Pkw-K0XCvOGWz10I';
const mail = (u) => `${u.trim().toLowerCase()}@login.dream-to-german.invalid`;
const load = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const DEFAULTS = { help: 'both', say: true, speed: 1, theme: 'auto', goal: 150, exam: 'A2', examDate: '2027-03-15' };
const empty = () => ({ profile: null, settings: { ...DEFAULTS }, settingsDirty: false, cards: {}, progress: {}, daily: {}, dirty: { cards: {}, progress: {}, daily: {} }, since: null });

let session = load('dtg:session', null);
const device = load('dtg:device', null) || (() => { const d = crypto.randomUUID().slice(0, 12); keep('dtg:device', d); return d; })();
const slot = () => 'dtg:data:' + (session?.uid || 'guest');
let st = { ...empty(), ...load(slot(), {}) };
st.settings = { ...DEFAULTS, ...st.settings };
export const sync = { state: 'idle', at: null };
const tell = () => dispatchEvent(new CustomEvent('dtg:sync'));
let timer;
const save = () => { if (!keep(slot(), st)) { sync.state = 'full'; tell(); } clearTimeout(timer); if (session) timer = setTimeout(push, 2500); };

export const user = () => session ? { username: session.username, name: st.profile?.display_name || session.username } : null;
export const settings = () => st.settings;
export function setSettings(o) { Object.assign(st.settings, o); st.settingsDirty = true; save(); }

// --- cards and progress -----------------------------------------------------------
export const card = (id) => st.cards[id];
export const cards = () => st.cards;
export function review(id, r) { const c = srs.rate(st.cards[id], r); const { days, ...row } = c; st.cards[id] = row; st.dirty.cards[id] = 1; bump({ reviews: 1, xp: r > 1 ? 2 : 1 }); return c; }
// Words taken out of a lesson later: their history stays saved, but they are no longer asked.
let gone = new Set(); export const forget = (ids) => { gone = new Set(ids || []); };
export const due = (now = Date.now()) => Object.keys(st.cards).filter((id) => !gone.has(id) && Date.parse(st.cards[id].due) <= now).sort((a, b) => srs.recall(st.cards[a], now) - srs.recall(st.cards[b], now));
export const get = (key) => st.progress[key]?.data;
export function set(key, data) { st.progress[key] = { data: { ...(st.progress[key]?.data || {}), ...data }, at: new Date().toISOString() }; st.dirty.progress[key] = 1; save(); dispatchEvent(new CustomEvent('dtg:progress')); }
/** plain: do not double; on: another day than today (streak shield). */
export function bump({ xp = 0, reviews = 0, seconds = 0, plain = false, on = day() }) {
  if (!plain && (st.progress.game?.data.boost || 0) > Date.now()) xp *= 2;
  const e = ((st.daily[on] ||= {})[device] ||= { xp: 0, reviews: 0, seconds: 0 });
  e.xp += xp; e.reviews += reviews; e.seconds += Math.round(seconds); st.dirty.daily[on] = 1; save();
}
export const onDay = (d) => Object.values(st.daily[d] || {}).reduce((a, e) => ({ xp: a.xp + e.xp, reviews: a.reviews + e.reviews, seconds: a.seconds + e.seconds }), { xp: 0, reviews: 0, seconds: 0 });
export function streak() { let d = day(), n = 0; if (!onDay(d).xp) d = addDays(d, -1); while (onDay(d).xp) { n++; d = addDays(d, -1); } return n; }
export const allDays = () => Object.keys(st.daily).sort();
export const exportAll = () => JSON.stringify({ username: session?.username, exported: new Date().toISOString(), settings: st.settings, cards: st.cards, progress: st.progress, daily: st.daily }, null, 1);

// --- network ------------------------------------------------------------------------
async function call(path, { method = 'GET', body, auth = true, headers = {}, keepalive } = {}) {
  const t = auth && session ? await token() : KEY;
  const r = await fetch(URL_ + path, { method, keepalive, headers: { apikey: KEY, Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body && JSON.stringify(body) });
  const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!r.ok) throw Object.assign(new Error(j?.error || j?.message || r.statusText), { status: r.status, code: j?.error_code || j?.error });
  return j;
}
const store = (j, username) => { session = { uid: j.user.id, username, access: j.access_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000 }; keep('dtg:session', session); };
let refreshing;
async function token() {
  const other = load('dtg:session', null); if (other && session && other.uid === session.uid && other.exp > session.exp) session = other; // another tab refreshed it
  if (session.exp - Date.now() > 6e4) return session.access;
  refreshing ||= (async () => {
    try { store(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh } }), session.username); }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { e.signedOut = true; } throw e; }
    finally { refreshing = null; }
  })();
  await refreshing; return session.access;
}
export async function signIn(username, password) {
  username = username.trim().toLowerCase();
  const j = await call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: mail(username), password } });
  clearTimeout(timer); store(j, username); st = { ...empty(), ...load(slot(), {}) }; st.settings = { ...DEFAULTS, ...st.settings }; await pull(); dispatchEvent(new CustomEvent('dtg:user'));
}
export async function signUp(username, password, name) {
  const r = await call('/functions/v1/account', { method: 'POST', auth: false, body: { action: 'signup', username, password, name } });
  const guest = session ? null : st;
  await signIn(username, password);
  if (guest && (Object.keys(guest.cards).length || Object.keys(guest.progress).length)) { // carry over what was learnt before signing up
    for (const k of ['cards', 'progress', 'daily']) { Object.assign(st[k], guest[k]); for (const id in guest[k]) st.dirty[k][id] = 1; }
    st.settings = guest.settings; st.settingsDirty = true; localStorage.removeItem('dtg:data:guest'); save(); push();
  }
  return r.recovery;
}
export async function resetPassword(username, code, password) {
  const r = await call('/functions/v1/account', { method: 'POST', auth: false, body: { action: 'reset', username, code, password } });
  await signIn(username, password); return r.recovery;
}
export async function signOut() {
  clearTimeout(timer); await push(); if (pending()) await push(); clearTimeout(timer); const left = pending();
  try { await call('/auth/v1/logout?scope=local', { method: 'POST' }); } catch { /* already expired */ }
  if (!left) localStorage.removeItem(slot()); // keep the copy only when something could not be uploaded
  session = null; localStorage.removeItem('dtg:session'); st = { ...empty(), ...load(slot(), {}) }; dispatchEvent(new CustomEvent('dtg:user'));
}
export async function deleteAccount() {
  await call('/functions/v1/account', { method: 'POST', body: { action: 'delete' } });
  clearTimeout(timer); localStorage.removeItem(slot()); localStorage.removeItem('dtg:session'); session = null; st = empty(); dispatchEvent(new CustomEvent('dtg:user'));
}
export const pending = () => Object.values(st.dirty).reduce((n, o) => n + Object.keys(o).length, 0) + (st.settingsDirty ? 1 : 0);

/** Ranking functions of the database; they answer only to signed-in learners. */
export const rpc = (name, body = {}) => call('/rest/v1/rpc/' + name, { method: 'POST', body });
export const fn = (name, body) => call('/functions/v1/' + name, { method: 'POST', body });

let pushing;
/** Uploads what changed. Anything that changes during an upload goes up in the next one. */
export function push() { return pushing ||= doPush().finally(() => { pushing = null; if (session && pending() && sync.state === 'saved') { clearTimeout(timer); timer = setTimeout(push, 1500); } }); }
async function doPush() {
  if (!session || !pending()) return;
  const uid = session.uid, s = st; sync.state = 'saving'; tell();
  const up = async (table, keys, rows, conflict) => {
    for (let i = 0; i < keys.length; i += 400) {
      const ks = keys.slice(i, i + 400), sent = ks.map(rows), snap = sent.map((x) => JSON.stringify(x));
      await call(`/rest/v1/${table}?on_conflict=${conflict}`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: sent });
      ks.forEach((k, n) => { if (JSON.stringify(rows(k)) === snap[n]) delete s.dirty[table][k]; }); // changed meanwhile: send again
    }
  };
  try {
    await up('cards', Object.keys(s.dirty.cards), (id) => ({ item_id: id, ...s.cards[id] }), 'user_id,item_id');
    await up('progress', Object.keys(s.dirty.progress), (k) => ({ key: k, ...s.progress[k] }), 'user_id,key');
    await up('daily', (Object.keys(s.dirty.daily).forEach((d) => { if (!s.daily[d]?.[device]) delete s.dirty.daily[d]; }), Object.keys(s.dirty.daily)), (d) => ({ day: d, device, ...s.daily[d][device] }), 'user_id,day,device');
    if (s.settingsDirty) { const sentSettings = JSON.stringify(s.settings); await call(`/rest/v1/profiles?user_id=eq.${uid}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { settings: s.settings } }); if (JSON.stringify(s.settings) === sentSettings) s.settingsDirty = false; }
    if (session?.uid === uid) { keep(slot(), s); sync.state = 'saved'; sync.at = Date.now(); }
  } catch (e) { { if (e.name !== 'TypeError' || !/fetch/.test(e.message)) console.warn('sync', e.message); sync.state = e.signedOut ? 'signedout' : 'offline'; } }
  tell();
}
export async function pull() {
  if (!session) return;
  const uid = session.uid;
  try {
    const since = st.since ? `&updated_at=gte.${encodeURIComponent(st.since)}` : ''; let top = st.since || '';
    const all = async (table, order) => { const out = []; for (let o = 0; ; o += 1000) { const r = await call(`/rest/v1/${table}?select=*${since}&order=${order}&limit=1000&offset=${o}`); out.push(...r); if (r.length < 1000) return out; } };
    const [p, c, g, d] = await Promise.all([call('/rest/v1/profiles?select=username,display_name,settings'), all('cards', 'item_id'), all('progress', 'key'), all('daily', 'day,device')]);
    if (session?.uid !== uid) return;
    for (const x of [...c, ...g, ...d]) if (x.updated_at > top) top = x.updated_at;
    st.profile = p[0]; if (p[0] && !st.settingsDirty) st.settings = { ...DEFAULTS, ...st.settings, ...p[0].settings };
    for (const x of c) { const l = st.cards[x.item_id]; if (!l || Date.parse(x.last) >= Date.parse(l.last)) { st.cards[x.item_id] = { s: x.s, d: x.d, due: x.due, last: x.last, reps: x.reps, lapses: x.lapses }; } }
    for (const x of g) { const l = st.progress[x.key]; if (!l || Date.parse(x.at) >= Date.parse(l.at)) st.progress[x.key] = { data: x.data, at: x.at }; }
    for (const x of d) if (x.device !== device || !st.daily[x.day]?.[device] || st.daily[x.day][device].xp < x.xp) (st.daily[x.day] ||= {})[x.device] = { xp: x.xp, reviews: x.reviews, seconds: x.seconds };
    st.since = top || null; keep(slot(), st); sync.state = 'saved'; sync.at = Date.now();
  } catch (e) { { if (e.name !== 'TypeError' || !/fetch/.test(e.message)) console.warn('sync', e.message); sync.state = e.signedOut ? 'signedout' : 'offline'; } }
  tell();
}
export async function start() { if (session) { await pull(); if (pending()) push(); } }
addEventListener('online', () => { push(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); else if (session && Date.now() - (sync.at || 0) > 6e4) start().then(() => dispatchEvent(new CustomEvent('dtg:progress'))); });
