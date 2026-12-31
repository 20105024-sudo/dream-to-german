// Read-aloud and the microphone. Lesson audio is recorded in advance (audio/<voice>/<hash>.mp3);
// anything without a recording falls back to the German voice of the device.
import { hash } from './util.js';
import { settings } from './store.js';
const player = new Audio(); player.preload = 'auto';
let token = 0, voices = [];
const loadVoices = () => { voices = (window.speechSynthesis?.getVoices() || []).filter((v) => /^de/i.test(v.lang)); };
loadVoices(); window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoices);
export const canRecord = !!(navigator.mediaDevices && window.MediaRecorder);
export const canHear = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const clean = (t) => String(t).normalize('NFC').replace(/\s+/g, ' ').trim();
export const file = (t, voice = 'thorsten') => `audio/${voice}/${hash(clean(t))}.mp3`;
export function stop() { token++; player.pause(); window.speechSynthesis?.cancel(); }
function device(t, rate, mine) {
  return new Promise((done) => {
    if (!window.speechSynthesis) return done(false);
    const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = rate * 0.95;
    const v = voices.find((x) => /natural|premium|enhanced|google/i.test(x.name)) || voices[0]; if (v) u.voice = v;
    u.onend = () => done(mine === token); u.onerror = () => done(false);
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    if (!voices.length) dispatchEvent(new CustomEvent('dtg:novoice'));
  });
}
/** Speaks German. Resolves true when it finished, false when something else took over. */
export async function say(text, { voice = 'thorsten', slow = false } = {}) {
  stop(); const mine = token, t = clean(text), rate = (settings().speed || 1) * (slow ? 0.7 : 1);
  const played = await new Promise((done) => {
    player.onended = () => done(true); player.onpause = () => { if (mine !== token) done(true); }; player.onerror = () => done(false);
    player.src = file(t, voice); player.defaultPlaybackRate = player.playbackRate = rate;
    player.play().catch((e) => { if (e.name === 'NotAllowedError' || e.name === 'AbortError') done(true); else done(false); });
  });
  if (mine !== token) return false;
  return played || device(t, rate, mine);
}
/** Listens once and resolves with what was understood ('' when nothing). */
export function hear(ms = 9000) {
  return new Promise((ok, no) => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return no(new Error('unsupported'));
    stop(); const r = new R(); r.lang = 'de-DE'; r.interimResults = false; r.maxAlternatives = 4; let got = null;
    r.onresult = (e) => { got = [...e.results[0]].map((x) => x.transcript); };
    r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') no(new Error(e.error)); };
    const t = setTimeout(() => r.stop(), ms); r.onend = () => { clearTimeout(t); ok(got || []); }; r.start();
  });
}
export async function record() {
  stop(); const s = await navigator.mediaDevices.getUserMedia({ audio: true }); const r = new MediaRecorder(s), bits = [];
  r.ondataavailable = (e) => bits.push(e.data); r.start();
  return () => new Promise((ok) => { r.onstop = () => { s.getTracks().forEach((t) => t.stop()); ok(URL.createObjectURL(new Blob(bits, { type: r.mimeType }))); }; r.stop(); });
}
