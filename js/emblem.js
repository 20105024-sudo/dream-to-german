// The seven rank badges, drawn from simple shapes. Everything here is our own design.
import { html, raw } from './util.js';
/** name, Bangla, language level, light, middle, dark, glow */
export const TIERS = [
  ['Novice', 'নবিশ', 'A1', '#eef3f6', '#9fb0ba', '#4b5a63', '#b9cbd6'],
  ['Brawler', 'লড়াকু', 'A2', '#ffe0bd', '#c9783a', '#5f2c10', '#ff9d52'],
  ['Gladiator', 'গ্ল্যাডিয়েটর', 'B1', '#ffffff', '#8fb4dd', '#274a78', '#7fc0ff'],
  ['Champion', 'চ্যাম্পিয়ন', 'B2', '#fff6c2', '#f0b41c', '#7a4a00', '#ffd34d'],
  ['Conqueror', 'বিজেতা', 'C1', '#d4ffe9', '#1fb583', '#064a3a', '#3dffb8'],
  ['Legend', 'কিংবদন্তি', 'C2', '#f3ddff', '#9b4bea', '#3a0f74', '#c77dff'],
  ['Titan', 'টাইটান', 'C2+', '#fff0b8', '#ef3d24', '#5c0710', '#ff6a2b'],
];
const ICON = [
  '<g transform="rotate(-38 100 102)"><path d="M95 78h10v56h-10z"/><path d="M78 64h36l10 10-10 10H78z"/></g>',
  '<g transform="rotate(-45 100 100)"><path d="M95 72h10v62h-10z"/><path d="M80 60h32l9 9-9 9H80z"/></g><g transform="rotate(45 100 100)"><path d="M95 72h10v62h-10z"/><path d="M120 60H88l-9 9 9 9h32z"/></g>',
  '<g transform="rotate(42 100 100)"><path d="M100 52l7 12v50H93V64z"/><path d="M82 114h36v7H82zM96 121h8v18h-8z"/></g><g transform="rotate(-42 100 100)"><path d="M100 52l7 12v50H93V64z"/><path d="M82 114h36v7H82zM96 121h8v18h-8z"/></g>',
  '<path d="M78 66h44v18c0 18-9 28-22 28s-22-10-22-28z"/><path d="M95 110h10v14H95zM82 124h36v9H82z"/><path d="M78 71H65c0 17 5 25 17 27l-2-7c-6-2-8-6-8-13h6zM122 71h13c0 17-5 25-17 27l2-7c6-2 8-6 8-13h-6z"/>',
  '<path d="M70 62h12v9h12v-9h12v9h12v-9h12v22l-9 8v32h9v10H70v-10h9V92l-9-8zM93 134v-20a7 7 0 0 1 14 0v20z" fill-rule="evenodd"/>',
  '<path d="M100 54l12.500 27.500 30 3.500-22.300 20.400 6 29.600L100 120l-26.200 15 6-29.600L57.500 85l30-3.500z"/>',
  '<path d="M112 48L70 106h25l-9 44 46-62h-27z"/>',
];
const SHAPE = ['M100 38l46 14v48c0 33-22 52-46 64-24-12-46-31-46-64V52z', 'M100 32l56 30v72l-56 32-56-32V62z', 'M100 28l16 16 36-4-2 62c-2 34-26 54-50 68-24-14-48-34-50-68l-2-62 36 4z'];
const CROWN = (y) => `<g transform="translate(0 ${y})"><path d="M66 30l-6-28 20 14L100-8l20 24 20-14-6 28z"/><circle cx="60" cy="1" r="4.500"/><circle cx="100" cy="-10" r="5.500"/><circle cx="140" cy="1" r="4.500"/></g>`;
let uid = 0;
/** One badge. Small ones in lists are still; big ones move. */
export function emblem(t, size = 120, { live = false, grey = false } = {}) {
  const [name, , , a, b, c] = TIERS[t], id = 'em' + ++uid, sh = SHAPE[t === 0 ? 0 : t === 1 ? 1 : 2], feathers = [0, 0, 3, 4, 5, 6, 8][t];
  const wing = Array.from({ length: feathers }, (_, i) => { const L = 66 - i * 5 + t * 2; return `<path transform="translate(128 ${104 + i * 3}) rotate(${-62 + i * (96 / feathers)})" d="M0-7C20-16 ${L * .7}-14 ${L} 0 ${L * .7} 8 20 10 0 7z"/>`; }).reverse().join('');
  const leaf = t === 3 || t === 5 ? Array.from({ length: 6 }, (_, i) => { const r = (20 + i * 21) * Math.PI / 180, x = 100 + Math.sin(r) * 78, y = 104 + Math.cos(r) * 78; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="12" transform="rotate(${(-20 - i * 21 + 62).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('') : '';
  const spikes = t === 6 ? Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 100 100)" d="M93 14L100-6l7 20z"/>`).join('') : '';
  return raw(`<svg class="emb ${live ? 'live' : ''} ${grey ? 'grey' : ''}" viewBox="-6 -14 212 200" width="${size}" height="${Math.round(size * .943)}" role="img" aria-label="${name}"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="${id}s"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><path d="${sh}"/></clipPath></defs>
<g stroke="${c}" stroke-width="2.500" stroke-linejoin="round" fill="url(#${id}a)">${spikes ? `<g class="spin">${spikes}</g>` : ''}${wing ? `<g class="wg r">${wing}</g><g transform="matrix(-1 0 0 1 200 0)"><g class="wg l">${wing}</g></g>` : ''}${leaf ? `<g>${leaf}</g><g transform="matrix(-1 0 0 1 200 0)">${leaf}</g>` : ''}</g>
<path d="${sh}" fill="url(#${id}a)" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><path d="${sh}" transform="translate(16 16) scale(.84)" fill="url(#${id}b)" stroke="${a}" stroke-width="2.500" stroke-linejoin="round"/>
<g fill="${a}" stroke="${c}" stroke-width="2.500" stroke-linejoin="round">${ICON[t]}</g>${t >= 4 ? `<g fill="url(#${id}a)" stroke="${c}" stroke-width="2.500" stroke-linejoin="round">${CROWN(t === 6 ? 6 : 12)}</g>` : ''}
${live ? `<g clip-path="url(#${id}c)"><rect class="shine" x="-60" y="0" width="46" height="200" fill="url(#${id}s)" transform="skewX(-18)"/></g>` : ''}</svg>`);
}
/** Badge with turning rays and sparks, for the big places. */
export const stage = (t, size = 190) => html`<div class="stage" style="--g:${TIERS[t][6]};--sz:${size}px"><i class="rays"></i><i class="halo"></i>${Array.from({ length: 6 + t * 2 }, (_, i) => html`<i class="spark" style="left:${(i * 37 + 9) % 100}%;animation-delay:${-(i * 0.71) % 4}s;animation-duration:${3 + i % 4 * .6}s"></i>`)}${emblem(t, size, { live: true })}</div>`;
/** Treasure chest: 0 wood, 1 silver, 2 gold, 3 rank chest in the rank's colour. */
export function chest(kind, size = 110) {
  const [a, b, c] = [['#d99a55', '#9a5c24', '#4d2a0c'], ['#f4f8fb', '#9eb2c0', '#45565f'], ['#fff3b0', '#f0b41c', '#7a4a00'], ['#ffd9f2', '#b03bd6', '#43085e']][kind], m = kind === 0 ? '#c8cfd3' : kind === 2 ? '#fffbe2' : '#ffcc00';
  return raw(`<svg class="chest" viewBox="0 0 160 140" width="${size}" height="${Math.round(size * .875)}" aria-hidden="true"><ellipse cx="80" cy="130" rx="62" ry="7" opacity=".22"/><g stroke="${c}" stroke-width="4" stroke-linejoin="round"><path d="M22 70h116v48a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8z" fill="${b}"/><path d="M22 70h116v14H22z" fill="${c}"/><path d="M38 70h14v56H38zM108 70h14v56h-14z" fill="${m}"/><g class="lid"><path d="M18 72c0-34 14-50 40-50h44c26 0 40 16 40 50z" fill="${a}"/><path d="M38 72V28c4-3 9-5 14-5.500V72zM122 72V28c-4-3-9-5-14-5.500V72z" fill="${m}"/></g><path class="lock" d="M68 62h24v26l-12 9-12-9z" fill="${m}"/></g></svg>`);
}
