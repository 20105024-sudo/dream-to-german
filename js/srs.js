// FSRS-6 scheduler with the published default weights (open-spaced-repetition/py-fsrs, MIT).
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const DECAY = -W[20], FACTOR = 0.9 ** (1 / DECAY) - 1, DAY = 864e5;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const d0 = (r) => W[4] - Math.exp(W[5] * (r - 1)) + 1;
/** Chance that the word is still remembered now. */
export const recall = (c, now = Date.now()) => (1 + FACTOR * Math.max(0, now - Date.parse(c.last)) / DAY / c.s) ** DECAY;
export const interval = (s, want = 0.9) => clamp(Math.round(s / FACTOR * (want ** (1 / DECAY) - 1)), 1, 3650);
/** rating: 1 again, 2 hard, 3 good, 4 easy */
export function rate(card, r, now = Date.now(), want = 0.9) {
  let s, d;
  if (!card) { s = W[r - 1]; d = clamp(d0(r), 1, 10); }
  else {
    const R = recall(card, now), S = card.s, D = card.d;
    if (now - Date.parse(card.last) < 0.4 * DAY) { let k = Math.exp(W[17] * (r - 3 + W[18])) * S ** -W[19]; if (r >= 2) k = Math.max(1, k); s = S * k; }
    else if (r === 1) s = Math.min(W[11] * D ** -W[12] * ((S + 1) ** W[13] - 1) * Math.exp((1 - R) * W[14]), S / Math.exp(W[17] * W[18]));
    else s = S * (1 + Math.exp(W[8]) * (11 - D) * S ** -W[9] * (Math.exp((1 - R) * W[10]) - 1) * (r === 2 ? W[15] : 1) * (r === 4 ? W[16] : 1));
    d = clamp(W[7] * d0(4) + (1 - W[7]) * (D + (10 - D) * -W[6] * (r - 3) / 9), 1, 10);
  }
  s = Math.max(0.001, s);
  const days = interval(s, want);
  // "Again" comes back in ten minutes; everything else is due at 4 a.m. local time on its day.
  let due; if (r === 1) due = now + 6e5; else { const x = new Date(now - 4 * 36e5); x.setDate(x.getDate() + days); x.setHours(4, 0, 0, 0); due = x.getTime(); }
  return { s, d, due: new Date(due).toISOString(), last: new Date(now).toISOString(), reps: (card?.reps || 0) + 1, lapses: (card?.lapses || 0) + (r === 1 && card ? 1 : 0), days: r === 1 ? 0 : days };
}
