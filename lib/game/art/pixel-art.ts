/* eslint-disable */
// @ts-nocheck
/*
 * 16비트 도트 그림 모듈.
 * docs/specs/story-run-mvp/prototype.html에서 사용자가 고른 그림체를 그대로 옮겨 왔습니다.
 * 도트 격자(G)를 한 장의 작은 화면에 모두 찍은 뒤 정수배로 확대하는 방식이라 손으로 쓴 저수준 코드입니다.
 * 그림이 바뀌지 않게 하려고 형식 검사와 린트는 끄고, 게임 규칙 쪽(engine, renderer)에서 이 모듈을 타입이 있는 얇은 껍데기로 감쌉니다.
 */

/* ───────── 1. 도트 도구 ───────── */
const memo = new Map();
const C = h => { let v = memo.get(h); if (v === undefined) { const n = parseInt(h.slice(1), 16); v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; memo.set(h, v); } return v; };
const rnd = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const th = (x, y) => B4[((y & 3) << 2) | (x & 3)];
const F = Math.floor, R = Math.round, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// 도트 격자. 색 하나가 칸 하나이고 반투명은 없다.
class G {
  constructor(w, h, wrap) { this.w = w | 0; this.h = h | 0; this.wrap = wrap; this.d = new Uint32Array(this.w * this.h); }
  p(x, y, c) { x = F(x); y = F(y); if (this.wrap) x = ((x % this.w) + this.w) % this.w; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c ? C(c) : 0; return this; }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); return this; }
  rd(x, y, w, h, c, k) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (k > th(F(x + i), F(y + j))) this.p(x + i, y + j, c); return this; }
  e(cx, cy, rx, ry, c, k = 1) { for (let y = F(cy - ry); y <= cy + ry; y++) for (let x = F(cx - rx); x <= cx + rx; x++) { const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b <= 1 && k > th(x, y)) this.p(x, y, c); } return this; }
  l(x0, y0, x1, y1, c, t = 1) { x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy; for (;;) { this.r(x0, y0, t, t, c); if (x0 === x1 && y0 === y1) break; const q = 2 * er; if (q >= dy) { er += dy; x0 += sx; } if (q <= dx) { er += dx; y0 += sy; } } return this; }
  poly(pts, c) { let lo = 1e9, hi = -1e9; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } for (let y = F(lo); y <= hi; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], m = y + 0.5; if ((ay <= m) !== (by <= m)) xs.push(ax + (m - ay) / (by - ay) * (bx - ax)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = R(xs[i]); x < R(xs[i + 1]); x++) this.p(x, y, c); } return this; }
  s(rows, x, y, pal, flip) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[flip ? row.length - 1 - i : i]; if (ch !== '.' && ch !== ' ') this.p(x + i, y + j, pal[ch] || '#ff00ff'); } }); return this; }
  b(g, x, y, flip) { for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const v = g.d[j * g.w + (flip ? g.w - 1 - i : i)]; if (!v) continue; let X = x + i; const Y = y + j; if (this.wrap) X = ((X % this.w) + this.w) % this.w; if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.d[Y * this.w + X] = v; } return this; }
  o(c, full) { const s = this.d.slice(), w = this.w, h = this.h, v = C(c); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (s[y * w + x]) continue; let n = (x && s[y * w + x - 1]) || (x < w - 1 && s[y * w + x + 1]) || (y && s[(y - 1) * w + x]) || (y < h - 1 && s[(y + 1) * w + x]); if (!n && full) n = (x && y && s[(y - 1) * w + x - 1]) || (x < w - 1 && y && s[(y - 1) * w + x + 1]) || (x && y < h - 1 && s[(y + 1) * w + x - 1]) || (x < w - 1 && y < h - 1 && s[(y + 1) * w + x + 1]); if (n) this.d[y * w + x] = v; } return this; }
  glow(cx, cy, r, c, k = 0.6, sq = 1) { for (let y = F(cy - r * sq); y <= cy + r * sq; y++) for (let x = F(cx - r); x <= cx + r; x++) { const d = 1 - Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) / sq) / r; if (d > 0 && Math.ceil(d * 5) / 5 * k > th(x, y)) this.p(x, y, c); } return this; }
  bands(y0, y1, cols, hold = 0.42) { const n = cols.length - 1; for (let y = y0; y < y1; y++) { const v = (y - y0) / Math.max(1, y1 - y0) * n, i = Math.min(n - 1, F(v)), f = clamp((v - i - hold) / (1 - hold), 0, 1); for (let x = 0; x < this.w; x++) this.p(x, y, f > th(x, y) ? cols[i + 1] : cols[i]); } return this; }
  to(ctx) { const im = ctx.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); ctx.putImageData(im, 0, 0); }
  cv() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; this.to(c.getContext('2d')); return c; }
}

// 스프라이트는 해상도와 무관한 도트 캔버스라 모듈에서 한 번만 만든다
const sprites = new Map();
const spr = (key, make) => { let c = sprites.get(key); if (!c) { c = make().cv(); sprites.set(key, c); } return c; };
// 배경 타일은 무대의 cache에 넣되 캔버스를 도트 크기로 바꿔 쓴다
const tile = (e, key, w, h, paint, wrap = true) => e.cache('a:' + key, w * 2, h * 2, x => { const cv = x.canvas; cv.width = w; cv.height = h; const g = new G(w, h, wrap); paint(g); g.to(x); });

/* 도트 화면: drawBackground에서 열고 drawHud에서 확대해 내보낸다. 시트처럼 따로 부르면 그 자리에서 내보낸다. */
const bufs = new Map(), mids = new Map(); let fr = null;
const pool = (m, w, h) => { const k = w + 'x' + h; let b = m.get(k); if (!b) { if (m.size > 24) m.clear(); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; b = { cv, c: cv.getContext('2d') }; m.set(k, b); } return b; };
const open = e => { const w = Math.ceil(e.W / 2), h = Math.ceil(e.H / 2), b = pool(bufs, w, h); b.c.clearRect(0, 0, w, h); b.c.imageSmoothingEnabled = false; return (fr = { e, w, h, c: b.c, cv: b.cv }); };
const flush = (c, e, f) => {
  const s = c.canvas.height / e.H * 2, near = Math.abs(s - R(s)) < 0.02; let src = f.cv;
  c.imageSmoothingEnabled = false;
  if (!near && s < 5) { // 정수배가 아니면 정수배로 키운 뒤 맞춰 줄여 도트 크기를 고르게 한다
    const n = Math.ceil(s), m = pool(mids, f.w * n, f.h * n); m.c.imageSmoothingEnabled = false; m.c.clearRect(0, 0, f.w * n, f.h * n); m.c.drawImage(f.cv, 0, 0, f.w * n, f.h * n); src = m.cv; c.imageSmoothingEnabled = true;
  }
  c.drawImage(src, 0, 0, f.w * 2, f.h * 2); fr = null;
};
const on = (c, e, fn) => { if (fr && fr.e === e) return fn(fr); const f = open(e); fn(f); flush(c, e, f); };
const put = (f, cv, x, y) => f.c.drawImage(cv, R(x), R(y));

/* ───────── 2. 도트 글자 ───────── */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const TWIN = { ㄲ: 'ㄱ', ㄸ: 'ㄷ', ㅃ: 'ㅂ', ㅆ: 'ㅅ', ㅉ: 'ㅈ' };
function jamo(P, ch, x, y, w, h) { // 자음 하나를 w×h 칸에 찍는다
  const H = (r, a = 0, b = w - 1) => { for (let i = a; i <= b; i++) P(x + i, y + r); }, V = (q, a = 0, b = h - 1) => { for (let i = a; i <= b; i++) P(x + q, y + i); }, m = (w - 1) >> 1, mid = (h - 1) >> 1;
  const legs = (r0, n) => { for (let i = 0; i < n; i++) { const s = n <= 2 ? i + 1 : R(i * m / (n - 1)); P(x + m - s, y + r0 + i); P(x + m + s, y + r0 + i); } };
  const ring = (r0, n) => { H(r0, 1, w - 2); H(r0 + n - 1, 1, w - 2); V(0, r0 + 1, r0 + n - 2); V(w - 1, r0 + 1, r0 + n - 2); };
  if (TWIN[ch]) { const q = (w - 1) >> 1; jamo(P, TWIN[ch], x, y, q, h); jamo(P, TWIN[ch], x + w - q, y, q, h); return; }
  switch (ch) {
    case 'ㄱ': H(0); if (h >= 6) { V(w - 1, 0, h - 4); P(x + w - 2, y + h - 3); P(x + w - 2, y + h - 2); P(x + w - 3, y + h - 1); } else V(w - 1); break;
    case 'ㄴ': V(0); H(h - 1); break;
    case 'ㄷ': H(0); V(0); H(h - 1); break;
    case 'ㄹ': if (h >= 5) { H(0); V(w - 1, 0, mid); H(mid); V(0, mid, h - 1); H(h - 1); } else if (h === 4) { H(0); P(x + w - 1, y + 1); H(2, 0, w - 1); P(x, y + 3); H(3); } else { H(0); H(1, 1, w - 2); H(2); } break;
    case 'ㅁ': H(0); H(h - 1); V(0); V(w - 1); break;
    case 'ㅂ': V(0); V(w - 1); H(h - 1); H(h >= 5 ? 2 : 1); break;
    case 'ㅅ': legs(0, h); break;
    case 'ㅇ': ring(0, h); break;
    case 'ㅈ': H(0); legs(1, h - 1); break;
    case 'ㅊ': P(x + m, y); H(1); legs(2, h - 2); break;
    case 'ㅋ': H(0); V(w - 1); H(h >= 4 ? 2 : 1, h >= 4 ? 0 : 2); break;
    case 'ㅌ': H(0); V(0); H(h >= 5 ? 2 : 1, 0, h >= 5 ? w - 1 : w - 3); H(h - 1); break;
    case 'ㅍ': H(0); H(h - 1); V(w > 5 ? 2 : 1); V(w > 5 ? w - 3 : w - 2); break;
    case 'ㅎ': if (h >= 5) { P(x + m, y); H(h >= 6 ? 2 : 1); ring(h >= 6 ? 3 : 2, h - (h >= 6 ? 3 : 2)); } else { H(0); ring(1, h - 1); } break;
  }
}
// 9×10 칸의 조합형 한글: 어떤 문구든 같은 도트 글자로 쓸 수 있다
function hangul(P, code, x, y) {
  const n = code - 0xAC00, i = CHO[F(n / 588)], v = JUNG[F((n % 588) / 28)], f = JONG[n % 28];
  const V = (q, a, b) => { for (let k = a; k <= b; k++) P(x + q, y + k); }, H = (r, a, b) => { for (let k = a; k <= b; k++) P(x + k, y + r); };
  const hz = 'ㅗㅛㅜㅠㅡ'.includes(v), mix = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' }[v];
  const vert = (u, b, t) => { if ('ㅐㅔㅒㅖ'.includes(u)) { V(6, 0, b); V(8, 0, b); if (u === 'ㅐ' || u === 'ㅒ') P(x + 7, y + t); else P(x + 5, y + t); } else { V(7, 0, b); if (u === 'ㅏ') P(x + 8, y + t); if (u === 'ㅑ') { P(x + 8, y + t - 1); P(x + 8, y + t + 1); } if (u === 'ㅓ') H(t, 5, 6); if (u === 'ㅕ') { H(t - 1, 5, 6); H(t + 1, 5, 6); } } };
  const narrow = 'ㅔㅖ'.includes(v) ? 4 : 5;
  if (hz && !f) { jamo(P, i, x + 1, y + (v === 'ㅡ' ? 1 : 0), 7, 5); if (v === 'ㅗ') { V(4, 6, 7); H(8, 0, 8); } if (v === 'ㅛ') { V(3, 6, 7); V(5, 6, 7); H(8, 0, 8); } if (v === 'ㅜ') { H(6, 0, 8); V(4, 7, 9); } if (v === 'ㅠ') { H(6, 0, 8); V(3, 7, 9); V(5, 7, 9); } if (v === 'ㅡ') H(8, 0, 8); }
  else if (hz) { jamo(P, i, x + 1, y, 7, 3); H(4, 0, 8); if (v === 'ㅗ') P(x + 4, y + 3); if (v === 'ㅛ') { P(x + 3, y + 3); P(x + 5, y + 3); } const d = v === 'ㅜ' || v === 'ㅠ'; if (v === 'ㅜ') P(x + 4, y + 5); if (v === 'ㅠ') { P(x + 3, y + 5); P(x + 5, y + 5); } if (f === 'ㄹ') jamo(P, f, x + 1, y + (d ? 7 : 6), 7, d ? 3 : 4); else jamo(P, f, x + 1, y + (d ? 7 : 6), 7, d ? 3 : 4); }
  else if (mix) { const [a, b] = mix; jamo(P, i, x, y, 5, f ? 3 : 5); const r = f ? 4 : 7; if (a === 'ㅗ') { P(x + 2, y + r - 1); if (!f) P(x + 2, y + r - 1); H(r, 0, 5); } if (a === 'ㅜ') { H(r - (f ? 0 : 1), 0, 5); P(x + 2, y + r + (f ? 1 : 0)); if (!f) P(x + 2, y + r + 1); } if (a === 'ㅡ') H(r, 0, 5); vert(b, f ? 5 : 9, f ? 2 : 4); if (f) jamo(P, f, x + 2, y + 7, 6, 3); }
  else if (!f) { jamo(P, i, x, y + 1, narrow, 7); vert(v, 9, 4); }
  else { jamo(P, i, x, y, narrow, 4); const tall = f === 'ㄹ'; vert(v, tall ? 3 : 4, 2); jamo(P, f, x + 2, y + (tall ? 5 : 6), 6, tall ? 5 : 4); }
}
const ASC = { // 5×7
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', 1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.', 2: '.###.|#...#|....#|..##.|.#...|#....|#####', 3: '.###.|#...#|....#|..##.|....#|#...#|.###.', 4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', 5: '#####|#....|####.|....#|....#|#...#|.###.', 6: '.###.|#....|####.|#...#|#...#|#...#|.###.', 7: '#####|....#|...#.|..#..|..#..|.#...|.#...', 8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|...#.|.##..',
  L: '#....|#....|#....|#....|#....|#....|#####', G: '.###.|#...#|#....|#.###|#...#|#...#|.###.', k: '#....|#....|#..#.|#.#..|##...|#.#..|#..#.', m: '.....|.....|##.#.|#.#.#|#.#.#|#.#.#|#.#.#', '!': '##|##|##|##|..|##|##', '?': '.###.|#...#|....#|..##.|..#..|.....|..#..', '.': '.|.|.|.|.|.|#', '+': '.....|..#..|..#..|#####|..#..|..#..|.....', x: '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#', ' ': '...|...|...|...|...|...|...', '-': '....|....|....|####|....|....|....', '>': '#....|.#...|..#..|...#.|..#..|.#...|#....',
  S: '.####|#....|#....|.###.|....#|....#|####.', O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', N: '#...#|##..#|#.#.#|#.#.#|#..##|#...#|#...#', P: '####.|#...#|#...#|####.|#....|#....|#....', Z: '#####|....#|...#.|..#..|.#...|#....|#####', K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', E: '#####|#....|#....|####.|#....|#....|#####' };
for (const k in ASC) ASC[k] = ASC[k].split('|');
const isH = c => c >= 0xAC00 && c <= 0xD7A3;
const tw = s => { let w = 0; for (const ch of s) w += isH(ch.charCodeAt(0)) ? 10 : ASC[ch] ? ASC[ch][0].length + 1 : 0; return w - 1; };
function txt(g, s, x, y, c) { // 한글 10도트 높이, 숫자와 영문은 아래에 맞춘 7도트 높이
  const P = (a, b) => g.p(a, b, c);
  for (const ch of s) { const k = ch.charCodeAt(0); if (isH(k)) { hangul(P, k, x, y); x += 10; } else if (ASC[ch]) { ASC[ch].forEach((r, j) => [...r].forEach((q, i) => q === '#' && P(x + i, y + 2 + j))); x += ASC[ch][0].length + 1; } }
  return g;
}
// 말풍선용 7도트 한글
const S7 = { 지: '#####..#|..#....#|..#....#|.#.#...#|#...#..#|.......#|.......#', 금: '.#####..|.....#..|#######.|........|.#####..|.#...#..|.#####..', 어: '.##....#|#..#...#|#..#.###|#..#...#|.##....#|.......#|.......#', 디: '####...#|#......#|#......#|#......#|####...#|.......#|.......#', 잠: '#####.#.|..#...##|.#.#..#.|#...#.#.|.######.|.#....#.|.######.', 깐: '##.##.#.|.#..#.##|.#..#.#.|......#.|.#......|.#......|.######.', 만: '####..#.|#..#..##|####..#.|......#.|.#......|.#......|.######.', 이: '.##....#|#..#...#|#..#...#|#..#...#|.##....#|.......#|.......#', 것: '####..#.|...#..#.|...####.|...#..#.|....#...|...#.#..|..#...#.', 좀: '#######.|..#.#...|...#....|#######.|.#####..|.#...#..|.#####..', '?': '.##.|#..#|...#|..#.|..#.|....|..#.', '!': '#|#|#|#|#|.|#', ' ': '..|..|..|..|..|..|..' };
for (const k in S7) S7[k] = S7[k].split('|');
const sw7 = s => [...s].reduce((a, ch) => a + S7[ch][0].length + 1, -1);
const txt7 = (g, s, x, y, c) => { for (const ch of s) { S7[ch].forEach((r, j) => [...r].forEach((q, i) => q === '#' && g.p(x + i, y + j, c))); x += S7[ch][0].length + 1; } return g; };
// 큰 제목: 시스템 글꼴을 작은 캔버스에 쓰고 임계값으로 잘라 도트로 만든다
function big(str, px) {
  const w = px * (str.length + 1), h = px + 10, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true });
  x.font = `900 ${px}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`; x.textBaseline = 'top'; x.fillText(str, 3, 4); const a = x.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0;
  const hit = (i, j) => a[(j * w + i) * 4 + 3] > 118; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (hit(i, j)) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  return { w: x1 - x0 + 1, h: y1 - y0 + 1, hit: (i, j) => hit(i + x0, j + y0) };
}
const title = (str, px, top, mid, low, edge, rim) => { const m = big(str, px), g = new G(m.w + 6, m.h + 7); for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.hit(i, j)) { const v = j / m.h, k = v < 0.36 ? top : v < 0.44 ? ((i + j) & 1 ? top : mid) : v < 0.68 ? mid : v < 0.76 ? ((i + j) & 1 ? mid : low) : low; g.p(i + 3, j + 2, k); } g.o(edge, true); const s = new G(g.w, g.h); s.b(g, 0, 1); s.map1(edge); s.b(g, 0, 0); if (rim) s.o(rim, true); return s; };
G.prototype.map1 = function (c) { const v = C(c); for (let i = 0; i < this.d.length; i++) if (this.d[i]) this.d[i] = v; return this; };

// 외곽선을 두른 글자 스프라이트
const label = (s, c, edge) => spr('lb:' + s + c + edge, () => { const g = new G(tw(s) + 2, 12); txt(g, s, 1, 1, c); return g.o(edge, true); });

/* ───────── 3. 주인공 ───────── */
const INK = '#1b1730';
const ME = { h: '#4a3038', H: '#75504e', i: '#33202c', s: '#ffd0a0', S: '#e59b78', k: INK, w: '#fffaf0', v: '#c9cde6', V: '#9fa5cc', b: '#c98a8e', m: '#8f4a44', r: '#f7a58c', T: '#ffffff', P: '#3f5fae', p: '#2c4183', X: '#a9623a', x: '#6f3a2c', R: '#ef3f46', q: '#b3243c', B: '#f0a040', c: '#b8682c', d: '#d98432', y: '#ffe27a', I: '#f7fbff', l: '#35b3c9', n: '#2a2a4c', D: '#7fd4ff' };
const FAR = { ...ME, P: '#2c4183', p: '#213065', X: '#7d452f', x: '#532a26', w: '#c9cde6', v: '#9fa5cc', s: '#e59b78', S: '#c47a62' };
const part = (g, rows, x, y, pal = ME, flip) => { const t = new G(rows[0].length + 2, rows.length + 2); t.s(rows, 1, 1, pal, flip).o(INK); g.b(t, x - 1, y - 1); };

// 머리 15×14. 눈꺼풀이 반쯤 내려온 지친 눈과 눈밑 그늘이 이 사람의 표식이다.
const HEAD = [
  '......hh.......',
  '.......hh.hh...',
  '...hhhhhhhhh...',
  '..hhHHHHhhhhhh.',
  '.hhHHHhhhhhhhhh',
  '.hHHhhhhhhhhhhh',
  '.hhhhhhhhshhhsh',
  '.hhhihhsshsshss',
  '.hhiisssssssssS',
  '.hiSSssssssssss',
  '..isSssssssssss',
  '..iisssssssssss',
  '....Sssssssssr.',
  '.....SSssssSS..'];
const FACE = { // 8행부터 덮어쓰는 표정
  run:   ['', '.......kkk..kkk', '.......wkT..wkT', '.......bkb..bkb', '.........ssmm..'],
  run2:  ['', '.......kkk..kkk', '.......wkT..wkT', '.......bkb..bkb', '.........ssmmm.'],
  blink: ['', '...............', '.......kkk..kkk', '.......bbb..bbb', '.........ssmm..'],
  hurt:  ['.......k.k..k.k', '........k....k.', '.......k.k..k.k', '.........sss...', '........mmmmm..'],
  happy: ['', '........k....k.', '.......k.k..k.k', '......rr.....rr', '........mTTm...'],
  down:  ['', '...............', '.......kkk..kkk', '.......bbb..bbb', '........smmms..'],
  jump:  ['.......kk...kk.', '.......wkk..wkk', '.......wkk..wkk', '.......bbb..bbb', '.........mmm...'],
};
const head = expr => { const g = new G(17, 17); g.s(HEAD, 1, 1, ME); g.s(FACE[expr], 1, 9, ME); if (expr === 'happy') g.s(['..mTTm..', '...mm...'], 8, 13, { ...ME, m: '#8d2f3d' }); if (expr === 'hurt') g.s(['mkkm', '.mm.'], 10, 13, ME); return g.o(INK); };

const TORSO = ['...wwwwwc.', '..wwwwwcww', '.wwwwwcwlw', '.vwwwcwlww', '.vwwcwwIIw', '.vvwcwwlIw', '.vvcwwwIIw', '.vVcvwwww.', '.VVvvwwww.', '.nnnnnyyn.'];
const LEGS = [
  ['........PPPP........', '........pPPPP.......', '.........pPPPP......', '..........pPPPP.....', '...........pPPPP....', '............pPPP..X.', '.............pPPPXXX', '..............pPXXXX', '...............XXXX.', '................xx..'],
  ['........PPPP........', '........pPPPP.......', '........ppPPPP......', '.........ppPPPP.....', '..........ppPPP.....', '...........pPPP.....', '..........ppPPP.....', '..........pPPP......', '..........XXXXXX....', '..........xxxxxxx...'],
  ['........PPPP........', '........PPPP........', '........pPPPP.......', '........ppPPP.......', '.........pPPP.......', '.........pPPP.......', '........ppPP........', '........pPPP........', '........XXXXXX......', '........xxxxxxx.....'],
  ['........PPPP........', '........PPPP........', '.......pPPPP........', '.......pPPPP........', '......ppPPP.........', '.....ppPPP..........', '.....pPPP...........', '....ppPPX...........', '....XXXXXX..........', '.....x.xxxx.........'],
  ['........PPPP........', '.......PPPPP........', '......pPPPPP........', '.....ppPPPP.........', '....ppPPPP..........', '..XppPPPP...........', '.XXXpPPP............', '.xXXXPP.............', '.xxXX...............', '..xx................'],
  ['........PPPP........', '........PPPP........', '.......PPPPP........', '.......PPPPP........', '.XXp.ppPPPPP........', 'xXXPPPPPPPP.........', 'xXXPPPPPPP..........', 'xxXpppppp...........', '.xx.................', '....................'],
  ['........PPPP........', '........PPPPPP......', '........PPPPPPPP....', '.........pPPPPPP....', '.......ppPPPPPp.....', '..XppPPPPPPpp.......', '.XXXPPPPPp..........', '.xXXXppp............', '.xxXX...............', '..xx................'],
  ['........PPPPPP......', '........PPPPPPPPP...', '.........pPPPPPPPP..', '..........pppPPPPP..', '............pPPPP...', '...........ppPPP....', '...........pPPP.....', '...........XXXXXX...', '...........xxxxxx...', '....................'],
];
const ARM = {
  back: ['.....www..', '....wwww..', '...wwww...', '..wwwv....', '..wvv.....', '..sss.....', '...sss....', '....ssSs..', '......ss..'],
  backHi: ['.....www..', '...wwwww..', '.wwwwww...', 'wwwwv.....', 'wvv.......', 'sss.......', '.sss......', '..sSs.....', '...ss.....'],
  mid: ['.www.....', '.wwww....', '.wwww....', '.vwwww...', '..vwwssss', '...vssssS', '......sss'],
  fwd: ['www.......', 'wwww....ss', 'vwwww..sss', '.vwwwwsss.', '..vwwwsS..', '...vvsS...'],
  down: ['.www', '.www', '.www', 'vwww', 'vwww', 'vwww', '.sss', '.sss', '.sss', '.SSs'],
  up: ['.....ss', '.....ss', '....sss', '....ss.', '...www.', '..wwww.', '.wwww..', 'wwww...', 'wwv....'],
  fling: ['ss.......', 'sss......', '.ssww....', '..wwww...', '...wwwww.', '....vwwww'],
};
const BAG = ['....ccc....', '...c...c...', 'dBBBBBBBBBd', 'BBBBBBBBBBB', 'BdBBBBBBBdB', 'cBddddddBBc', 'dcccyyccccd', 'dBBByyBBBBd', 'dddddddddcc', '.ccccccccc.'];
const TIES = [
  ['................', '..RRRR..........', '.RRyRRRR.....RRR', 'RRyRRRyRRRRRRRRR', '.qRRRyRRqqqRRqq.', '...qqqq.........'],
  ['..RR............', '.RRRRR..........', 'RRyRRyRR.....RRR', '.qyRRyRRRRRRRRRR', '...qRRRqqqRRqq..', '.....qq.........'],
  ['................', '...RR...........', '.RRRRRR.....RRRR', 'RRyRRyRRRRRRRRRR', 'qyRRyRRRqqRRqq..', '.qqqqqq.........'],
  ['................', '.....RRR........', '...RRyRRRR..RRRR', '.RRyRRyRRRRRRRRR', 'RRyRRRqqqqRRqq..', 'qqRRqq..........']];
const TIEDOWN = ['RRR', 'qRq', '.R.', 'RRy', 'RyR', 'yRR', 'RRR', '.q.'];

// 한 프레임을 부품으로 조립한다. 기준점은 (22, 46): 두 발 사이 바닥
const PW = 48, PH = 50, AX = 22, AY = 46;
const BOB = [0, 1, 0, -1, 0, 1, 0, -1];
function frame(pose, i) {
  const g = new G(PW, PH);
  if (pose === 'run') {
    const b = BOB[i], far = (i + 4) % 8, nearArm = ['back', 'back', 'mid', 'fwd', 'fwd', 'fwd', 'mid', 'backHi'][i], farArm = ['fwd', 'fwd', 'mid', 'back', 'backHi', 'back', 'mid', 'fwd'][i];
    const off = { back: 13, backHi: 13, mid: 18, fwd: 20 }, dy = { back: 0, backHi: 0, mid: 0, fwd: 0 };
    part(g, ARM[farArm], off[farArm] + 6, 27 + b + dy[farArm], FAR);
    part(g, LEGS[far], 11, 35, FAR);
    part(g, BAG, 6, 27 + BOB[(i + 7) % 8] + b);
    part(g, LEGS[i], 11, 35);
    part(g, TORSO, 16, 26 + b);
    part(g, TIES[i >> 1], 8, 23 + b);
    g.b(head(i === 6 ? 'run2' : 'run'), 15, 11 + b);
    part(g, ARM[nearArm], off[nearArm], 28 + b + dy[nearArm]);
    if (i < 4) g.s(['.D', 'DT', 'DD'], 13 - (i >> 1), 13 + b - (i & 1), ME); // 땀방울
  } else if (pose === 'jump') {
    part(g, ARM.up, 28, 17, FAR); part(g, LEGS[4], 11, 33, FAR); part(g, BAG, 5, 22); part(g, LEGS[7], 11, 33); part(g, TORSO, 16, 25); part(g, TIES[1], 7, 20); g.b(head('jump'), 15, 10); part(g, ARM.backHi, 12, 27);
  } else if (pose === 'hurt') {
    part(g, ARM.up, 25, 20, FAR); part(g, LEGS[0], 12, 35, FAR); part(g, BAG, 4, 24); part(g, LEGS[7], 12, 35); part(g, TORSO, 14, 26); part(g, TIES[2], 12, 24, ME, true); g.b(head('hurt'), 11, 11); part(g, ARM.fling, 6, 24);
  } else if (pose === 'idle') {
    const b = i; part(g, LEGS[2], 14, 35, FAR); part(g, BAG, 7, 30 + b); part(g, LEGS[2], 10, 35); part(g, TORSO, 16, 26 + b);
    part(g, TIEDOWN, 22, 26 + b); g.b(head(i === 1 ? 'blink' : 'run'), 15, 12 + b); part(g, ARM.down, 17, 28 + b);
  } else if (pose === 'happy') {
    part(g, ['....ss', '...sss', '...ss.', '..www.', '.www..', 'www...', 'www...'], 27, 18 - i, FAR); part(g, LEGS[2], 15, 35, FAR); part(g, BAG, 5, 28 - i); part(g, LEGS[2], 9, 35); part(g, TORSO, 16, 26); part(g, TIEDOWN, 22, 26); g.b(head('happy'), 15, 11); part(g, ARM.up, 11, 18 + i, ME, true);
  }
  return g;
}
// 엎어진 자세: 턱을 바닥에 대고 엉덩이만 솟았다
const DOWN = ['...........PPPPPP.......', '..........PPPPPPPnw.....', '.........pPPPPPPPnwwww..', '.X......ppPPPPPPpnwwwwww', 'XXX..pppPPPPPPpp.vwwwwww', 'XXXPPPPPPPPpp....vvwwwww', 'xXXPPPPPPPp.......vvwwww', 'xxPPPPPPpp.........vvvww', '.xxppppp............vvv.'];
const down = () => { const g = new G(58, 30); part(g, BAG, 1, 18); part(g, DOWN, 11, 19); part(g, ['vwwssssss', 'vvwSSssss'], 43, 26, FAR); g.b(head('down'), 31, 12); part(g, ['wwww.....', 'vwwwssss.', '.vvwsssss'], 29, 25); g.s(['D', 'D'], 47, 24, ME); return g; };

function player(f, x, y, pose, phase, t, boost) {
  let i = 0; const X = R(x / 2), Y = R(y / 2);
  if (pose === 'down') { const cv = spr('p:down', down); put(f, cv, X - 29, Y - 29); const k = F(t * 2) % 4; if (k) put(f, spr('p:zz' + k, () => new G(9, 9).s(['.kkk.', 'k...k', 'k.w.k', '.kkk.'].slice(0, 4), 1 + k, 4 - k, { k: '#8d93c4', w: '#dfe3ff' })), X + 14, Y - 30); return; }
  if (pose === 'run') i = F(phase * 8) % 8; else if (pose === 'idle') i = F(t * 1.6) & 1; else if (pose === 'happy') i = F(t * 5) & 1;
  const key = 'p:' + pose + i, cv = spr(key, () => frame(pose, i)); let hop = pose === 'happy' ? R(Math.abs(Math.sin(t * 6)) * 3) : 0; const bx = X - AX, by = Y - AY - hop;
  if (boost) { // 잔상은 반투명 대신 체크무늬로 남긴다
    const tint = (k, c) => spr(key + 'g' + k, () => { const g = frame(pose, i); g.map1(c); for (let b = 0; b < g.h; b++) for (let a = 0; a < g.w; a++) if (k === 2 ? (a + b) & 1 || a & 1 : (a + b) & 1) g.p(a, b, 0); return g; });
    put(f, tint(2, '#ffd84a'), bx - 17, by); put(f, tint(1, '#ff8a3c'), bx - 9, by);
    for (let n = 0; n < 5; n++) { const q = F(t * 60 + n * 23) % 46; f.c.fillStyle = n & 1 ? '#fff6c4' : '#ffd84a'; f.c.fillRect(X - 14 - q, Y - 8 - n * 6, 9 - (n % 3) * 2, 1); }
  }
  if (pose === 'hurt' && F(t * 14) & 1) put(f, spr(key + 'w', () => { const g = frame(pose, i), o = C(INK); for (let k = 0; k < g.d.length; k++) if (g.d[k] && g.d[k] !== o) g.d[k] = C('#ffd9d0'); return g; }), bx, by); else put(f, cv, bx, by);
  if (pose === 'hurt') for (let n = 0; n < 3; n++) { const a = t * 7 + n * 2.1; put(f, spr('p:star', () => new G(7, 7).s(['..y..', '.yyy.', 'yyTyy', '.yyy.', '.y.y.'], 1, 1, ME).o(INK)), X - 5 + Math.cos(a) * 12, Y - 40 + Math.sin(a) * 4); }
  if (pose === 'run' && (i === 3 || i === 7 || i === 4 || i === 0)) put(f, spr('p:dust' + (i & 3), () => i & 3 ? new G(8, 5).s(['...kk', '.kkkk', 'kkkk.'], 1, 1, { k: '#e8dcc8' }) : new G(8, 5).s(['k..k', '...kk', 'k.k..'], 0, 1, { k: '#e8dcc8' })), X - 15, Y - 4);
}

/* ───────── 4. 장애물과 아이템 ───────── */
const boxed = (rows, pal, o = INK) => new G(rows[0].length + 2, rows.length + 2).s(rows, 1, 1, pal).o(o);
const OBS = {
  cart: () => boxed(['.....wwwwwwww.....', '....wwwvvvwww.....', '...wwwwwwwwwww....', '..yyyyyyyyyyy..m..', '..YYYYYYYYYYY..mm.', '..wwwwwwwwwwwv.m..', '..vwvvwvvvvwvv.m..', '..bbbbbbbbbbbb.m..', '..BBBBBBBBBBBB.m..', '..cccccttccccd.m..', '..cccccttccccd.m..', '..ccrccttccccd.m..', '..dddddddddddd.m..', 'mmmmmmmmmmmmmmmmm.', 'MMMMMMMMMMMMMMMMM.', '..kkk.......kkk...', '..kgk.......kgk...'].map(r => r), { w: '#fffaf0', v: '#b9bfd8', y: '#ffd25a', Y: '#d99a2e', m: '#aab4c8', M: '#69718f', b: '#4f8fd9', B: '#2f60a8', c: '#d29a5f', d: '#9c6a3e', t: '#f0d3a0', r: '#e0463f', k: '#3a3450', g: '#c5cbe0' }),
  cone: () => boxed(['....oO....', '....oO....', '...oooO...', '...wwwv...', '...wwwv...', '..ooooOO..', '..ooooOO..', '..wwwwvv..', '.wwwwwvvv.', '.oooooOOO.', '.oooooOOO.', 'ooooooOOOO', 'OOOOOOOOOO'], { o: '#ff7a2e', O: '#cf4522', w: '#fff6e6', v: '#c9c3d4' }),
  pigeon: n => boxed(n ? ['........ggg.', '.......ggegO', '.......gggg.', '......nnnn..', '.ddgggmNN...', 'ddwGGGGggg..', '..GGGGGggg..', '...GGGggg...', '.....f.f....', '....ff.ff...'].slice(0, 9) : ['............', '.......ggg..', '......ggegO.', '......nnnn..', '.ddgggmNNn..', 'ddwGGGGggg..', '..GGGGGggg..', '...GGGggg...', '.....f..f...'], { g: '#a9b6d6', G: '#7d89b4', d: '#4d5580', w: '#e8ecf8', n: '#3fae92', N: '#2f8a86', m: '#9a5fb0', e: '#ff4a3a', O: '#ffb547', f: '#ff7a5a' }),
  barrier: n => { const g = new G(23, 17), q = { o: '#ff8a2e', O: '#d95a1e', w: '#fff6e6', v: '#c9c3d4' }; g.r(3, 3, 2, 13, '#8d95ae').r(18, 3, 2, 13, '#8d95ae').r(4, 3, 1, 13, '#626a88').r(19, 3, 1, 13, '#626a88').r(1, 14, 6, 2, '#626a88').r(16, 14, 6, 2, '#626a88'); for (const [y, h] of [[4, 5], [10, 3]]) for (let j = 0; j < h; j++) for (let i = 1; i < 22; i++) { const s = F((i + j) / 4) & 1; g.p(i, y + j, j === h - 1 ? (s ? q.O : q.v) : s ? q.o : q.w); } g.r(3, 1, 2, 2, n ? '#ffef8a' : '#e03c3c').r(18, 1, 2, 2, n ? '#e03c3c' : '#ffef8a'); return g.o(INK); },
  tire: () => { const g = new G(17, 16); g.e(8.5, 8, 7.5, 7, '#565a78').e(8, 7.5, 6.6, 6.2, '#6f7494').e(8.5, 8, 5.6, 5.2, '#3d3f5c'); for (let a = 0; a < 12; a++) { const q = a * Math.PI / 6; g.p(8.5 + Math.cos(q) * 6.9, 8 + Math.sin(q) * 6.4, '#34364f'); } g.e(8.5, 8, 4.4, 4, '#fff6e6').e(8.5, 8, 3.6, 3.2, '#c23b3f').e(8.5, 8, 2.6, 2.3, '#8d93b4').e(8.5, 8, 1.2, 1.2, '#34364f').l(4, 2, 7, 1, '#b4b9d6'); return g.o(INK); },
  trash: () => boxed(['.....kk..........', '....kkkk..gg.....', '.....kk...ggg....', '...bbbbb...gg....', '..bbBBBbb.wwww...', '.bbBbbbbbwwwwww..', '.bBbbbbbwwTwwwww.', '.bbbbbbbwTwwwwww.', 'bbbbbbbwwwwwwwwww', 'bbbbbbbwggggggwvw', 'bbbbbbbwwgwwgwwvw', 'kbbbbbbwggggggvvw', 'kbbbbbkwwwwwwwvvw', 'kkbbbbkwwwwwwvvvv', '.kkkkkkvvvvvvvvv.'], { k: '#4a3f78', b: '#6c60a8', B: '#a79ede', w: '#fff0c4', T: '#ffffff', v: '#d9b878', g: '#3f9a5c' }),
  cat: n => boxed([n ? 'c..............' : '.c.............', n ? 'cc.............' : '..c........o..o', n ? '.c.........o..o' : '..cc.......oooo', n ? '.cc........oooo' : '...c......oeoeo', n ? '..co.oooooooeoe' : '..cooooooooooow', n ? '..oocoocooooooo' : '..oocoocoooowpw', '..oocoocooooww.', '..ooooooowww...', '..oooowwwww....', '..oo.oo.oo.oo..', '..cc.cc.ww.ww..'], { o: '#ffa64a', c: '#d66a28', e: '#3bf08a', w: '#fff3dc', p: '#ff7f8a' }),
  bike: n => { const g = new G(25, 18), M = '#34d0b0', m = '#1f8d8a'; for (const cx of [6, 19]) { g.e(cx, 12, 5.5, 5.5, '#e9ecf8').e(cx, 12, 4.4, 4.4, 0).e(cx, 12, 1.2, 1.2, '#e9ecf8'); for (let a = 0; a < 4; a++) { const q = a * Math.PI / 4 + n * 0.4; g.l(cx - Math.cos(q) * 4 - .5, 12 - Math.sin(q) * 4 - .5, cx + Math.cos(q) * 4 - .5, 12 + Math.sin(q) * 4 - .5, '#8d95b8'); } } g.l(6, 11, 9, 5, M, 1).l(5, 12, 11, 12, m, 1).l(9, 5, 12, 12, M, 1).l(9, 6, 17, 5, M, 2).l(12, 12, 17, 6, m, 1).l(17, 3, 19, 12, M, 1).r(7, 3, 5, 2, '#c5553a').r(15, 1, 3, 1, '#f5f0e0').r(17, 1, 1, 3, '#aab4c8').r(18, 4, 4, 3, '#d9a05a').r(18, 4, 4, 1, '#f0c98a').r(11, 11, 2, 2, '#ffd25a'); return g.o(INK); },
};
function obstacle(f, o, t) {
  const n = o.kind === 'pigeon' ? F(t * 5) & 1 : o.kind === 'cat' ? F(t * 2.5) & 1 : o.kind === 'barrier' ? F(t * 4) & 1 : 0, cv = spr('o:' + o.kind + n, () => OBS[o.kind](n));
  const x = R(o.x / 2), y = R(o.y / 2), hw = cv.width >> 1;
  put(f, spr('o:sh' + hw, () => { const g = new G(hw * 2 + 6, 4); g.e(hw + 3, 2, hw + 2, 2, '#14102a', 0.6); return g; }), x - hw - 3, y - 2); put(f, cv, x - hw, y - cv.height);
}
const COINW = [10, 8, 4, 2, 4, 8];
const coin = i => { const w = COINW[i], g = new G(12, 12), cx = 6; g.e(cx, 6, w / 2, 5, '#ffc42e'); if (w > 4) { g.e(cx + .5, 6.5, w / 2 - 1, 4, '#e08a1a').e(cx, 6, w / 2 - 1.2, 3.8, '#ffd955'); if (w > 8) g.s(['o..o', 'o..o', 'oooo', '.oo.'].map(r => r), 4, 4, { o: '#c26a10' }); else g.r(5, 4, 2, 4, '#c26a10'); g.p(cx - w / 2 + 2, 3, '#fffbe0').p(cx - w / 2 + 1, 4, '#fffbe0'); } else g.r(cx - w / 2, 2, 1, 7, '#fff3b0'); return g.o('#5a2410'); };
const badge = (ring, lit, dark, rows, pal) => { const g = new G(21, 21); g.e(10.5, 10.5, 9.5, 9.5, '#ffffff').e(10.5, 10.5, 8.3, 8.3, dark).e(10, 10, 7.6, 7.6, ring); for (let y = 2; y < 9; y++) for (let x = 2; x < 19; x++) if (g.at(x, y) === C(ring) && (y < 6 || (x + y) & 1)) g.p(x, y, lit); const ic = new G(rows[0].length + 2, rows.length + 2).s(rows, 1, 1, pal).o(INK); g.b(ic, 10 - (ic.w >> 1) + (ic.w & 1 ? 0 : 0), 10 - (ic.h >> 1)); return g.o(INK); };
const ITEM = {
  tonic: () => badge('#3fc46a', '#8bea8e', '#1f8a58', ['..yyy..', '..YYY..', '...n...', '..nNb..', '.nNbbb.', '.nNbbb.', '.wwrww.', '.wrrrw.', '.wwrww.', '.nNbbb.', '.bbbbb.'].map(r => r), { y: '#ffe27a', Y: '#d99a2e', n: '#a8531f', N: '#e89a4a', b: '#7c3416', w: '#fff6e6', r: '#e0303c' }),
  bus: () => badge('#3d8ff0', '#86c6ff', '#1f5cc0', ['.yyyyyyyyy.', 'yyggggggyyy', 'ykDDDkDDDky', 'ykDddkDddky', 'ykdddkdddky', 'yyyyyyyyyyy', 'yTTyyyyyTTy', 'YYYkkkkkYYY', '.kk.....kk.'], { y: '#ffd23e', Y: '#e08a1a', g: '#fff6e6', k: '#2a2a4c', D: '#d9f4ff', d: '#7fc0e8', T: '#ffffff' }),
  subway: () => badge('#b14fe0', '#e09aff', '#7a2ab0', ['..ggggggg..', '.gwwwwwwwg.', '.gkkkkkkkg.', '.gkDDkDDkg.', '.gkDdkDdkg.', '.gkddkddkg.', '.gwwwwwwwg.', '.gTTwwwTTg.', '.ggggggggg.', '..k.....k..', '.k.......k.'], { g: '#ffb627', w: '#f2f4fb', k: '#2a2a4c', D: '#d9f4ff', d: '#7fc0e8', T: '#ff6a5a' }),
};
const spark = (f, x, y, k) => { if (k > 2) return; const a = k === 1 ? 2 : 1; f.c.fillStyle = '#ffffff'; f.c.fillRect(x - a, y, a * 2 + 1, 1); f.c.fillRect(x, y - a, 1, a * 2 + 1); };
function item(f, i, t) {
  const x = R(i.x / 2), y = R(i.y / 2);
  if (i.kind === 'coin') { const n = F(t * 10) % 6; put(f, spr('c:' + n, () => coin(n)), x - 6, y - 6); return; }
  const b = R(Math.sin(t * 4) * 1.4), cv = spr('i:' + i.kind, ITEM[i.kind]), k = F(t * 8) % 12; put(f, cv, x - 10, y - 10 + b); spark(f, x + 8, y - 8 + b, k); spark(f, x - 9, y + 5 + b, (k + 6) % 12);
}

/* ───────── 5. 배경 ───────── */
const shadow = (f, x, y, r) => { const w = R(r); put(f, spr('sh' + w, () => new G(w * 2 + 2, 5).e(w + 1, 2.5, w, 2.2, '#14102a', 0.6)), x / 2 - w - 1, y / 2 - 3); };
const lay = (f, e, key, w, y, h, par, paint) => { const cv = tile(e, key, w, h, paint); for (let x = -(F(e.scroll * par / 2) % w); x < f.w; x += w) f.c.drawImage(cv, x, y); };
const still = (f, e, key, y, h, paint) => f.c.drawImage(tile(e, key, f.w, h, paint, false), 0, y);
const GY = 139; // 바닥이 시작되는 줄

const cloud = (g, x, y, w, top, low) => {
  const n = F(w / 9), q = rnd(x * 7 + y * 13 + w), t = new G(w + 24, 40);
  for (const [c, d] of [[low, 0], [top, 1]]) { const p = rnd(x * 7 + y * 13 + w); for (let i = 0; i < n; i++) { const k = Math.sin((i + 0.5) / n * Math.PI); t.e(12 + (i + 0.5) * 9 + d, 26 - k * w * 0.08 - d * 2, 6 + k * 4 + p() * 3 - d, 2.5 + k * w * 0.09 + p() * 2 - d, c); } }
  for (let b = 26; b < 40; b++) for (let a = 0; a < t.w; a++) t.p(a, b, 0); // 밑면은 평평하게
  for (let a = 0; a < t.w; a++) for (let b = 22; b < 26; b++) if (t.at(a, b) && (b > 23 || (a + b) & 1)) t.p(a, b, low);
  g.b(t, x - 12, y - 14); void q;
};
const streak = (g, x, y, w, c, c2) => { g.r(x + 4, y, w - 10, 1, c).r(x, y + 1, w, 1, c).r(x + 8, y + 2, w - 22, 1, c2 || c); };
const city = (g, seed, base, c, o) => {
  const q = rnd(seed); let x = 0;
  while (x < g.w) {
    const w = F(o.w[0] + q() * o.w[1]), h = F(o.h[0] + q() * o.h[1]); g.r(x, base - h, w, h, c[0]).r(x + w - 2, base - h, 2, h, c[1]); if (q() < 0.4) g.r(x + F(w / 2), base - h - 4, 2, 4, c[0]);
    for (let b = base - h + 3; b < base - 3; b += 4) for (let a = x + 2; a < x + w - 3; a += 3) g.r(a, b, 2, 2, q() < o.lit ? c[3 + F(q() * (c.length - 3))] : c[2]);
    x += w + F(q() * (o.gap || 1));
  }
};
// 나무: 어두운 덩어리, 중간, 빛 받는 잎 순서로 쌓는다. p = [어둠, 중간, 밝음, 줄기, 줄기 그늘]
const tree = (g, x, base, r, p, seed, trunk = 14) => {
  const q = rnd(seed), cy = base - trunk - r * 0.72, bl = [];
  g.r(x - 1, base - trunk - 2, 3, trunk + 2, p[3]).r(x + 1, base - trunk - 2, 1, trunk + 2, p[4]).l(x, base - trunk, x - 4, base - trunk - 5, p[3]).l(x + 1, base - trunk, x + 5, base - trunk - 6, p[4]);
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + q(), d = r * (0.42 + q() * 0.22); bl.push([x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, r * (0.36 + q() * 0.2)]); }
  bl.push([x, cy, r * 0.7]);
  for (const b of bl) g.e(b[0], b[1] + 1, b[2], b[2] * 0.92, p[0]);
  for (const b of bl) g.e(b[0] + 1.5, b[1] - 1.5, b[2] * 0.82, b[2] * 0.72, p[1]);
  for (const b of bl) if (b[1] < cy + r * 0.2) g.e(b[0] + 2, b[1] - 3, b[2] * 0.5, b[2] * 0.4, p[2], 0.85);
  for (let i = 0; i < r * 5; i++) { const a = q() * 6.28, d = r * q(); g.p(x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, p[F(q() * 3)]); }
};
const hedge = (g, x, w, base, h, p, seed) => { const q = rnd(seed); for (let i = 0; i < w; i++) { const t = h - 1 + (F(q() * 3) - 1); for (let j = 0; j < t; j++) g.p(x + i, base - 1 - j, j > t - 3 ? (q() < 0.6 ? p[2] : p[1]) : q() < 0.25 ? p[1] : p[0]); } };
const stars = (g, seed, n, y1, cs) => { const q = rnd(seed); for (let i = 0; i < n; i++) { const x = F(q() * g.w), y = F(q() * y1); g.p(x, y, cs[F(q() * cs.length)]); if (q() < 0.08) g.p(x - 1, y, cs[0]).p(x + 1, y, cs[0]).p(x, y - 1, cs[0]).p(x, y + 1, cs[0]).p(x, y, '#ffffff'); } };
const speck = (g, seed, n, y0, y1, a, b) => { const q = rnd(seed); for (let i = 0; i < n; i++) g.p(q() * g.w, y0 + q() * (y1 - y0), q() < 0.5 ? a : b); };

/* 유리 외벽: 층마다 흰 슬래브, 칸마다 하늘이 다르게 비친다 */
const SP = { f: '#efe4cb', F: '#b8aa93', d: '#6d8f9b', m: '#82a5ab', l: '#a5c3be', s: '#f6dca0', S: '#eec27e' };
const glass = (g, x, y, w, h, fh, mw, seed) => {
  const q = rnd(seed); g.r(x, y, w, h, SP.F);
  for (let b = y; b < y + h - 3; b += fh) {
    for (let a = x + 1; a < x + w - 1; a += mw) {
      const d = (((a - x) * 0.9 - (b - y) * 1.2) % 58 + 58) % 58, n = q(), c = d < 10 ? SP.s : d < 15 ? (n < 0.5 ? SP.S : SP.l) : d < 26 ? SP.l : n < 0.2 ? SP.d : SP.m, ww = Math.min(mw - 1, x + w - 1 - a), hh = Math.min(fh - 3, y + h - b - 3);
      g.r(a, b + 3, ww, hh, c); if (hh > 3) g.r(a, b + 3, ww, 1, d < 15 ? SP.S : SP.d);
    }
    g.r(x, b, w, 2, SP.f).r(x, b + 2, w, 1, SP.F);
  }
  g.r(x, y, 2, h, SP.f).r(x + w - 2, y, 2, h, SP.F);
};

function sciencepark(f, e) {
  still(f, e, 'sp-sky', 0, GY, g => {
    const sx = F(g.w * 0.8), sy = 62;
    g.bands(0, 118, ['#6ea7cf', '#8dbcd2', '#b2cfcd', '#d8dbbd', '#f2dca6', '#fac985', '#f9b673']);
    g.glow(sx, sy, 46, '#ffe9b4', 0.7).e(sx, sy, 13, 13, '#fff1c2').e(sx, sy, 11, 11, '#fffbe6'); g.r(0, 118, g.w, 21, '#e9c494');
  });
  lay(f, e, 'sp-cl', 320, 14, 70, 0.03, g => { cloud(g, 20, 30, 70, '#fff3d8', '#f0cfa6'); cloud(g, 150, 18, 46, '#f3efe0', '#cfd3c6'); cloud(g, 235, 46, 60, '#fff0cf', '#f2c898'); streak(g, 110, 52, 40, '#fbe3b4'); });
  lay(f, e, 'sp-far', 320, 70, 70, 0.08, g => {
    for (let x = 0; x < 320; x++) { const h = 20 + Math.sin(x / 320 * 6.283 * 2) * 7 + Math.sin(x / 320 * 6.283 * 5 + 1) * 3; g.r(x, 70 - h, 1, h, '#c4bd9c').p(x, 70 - h, '#d5cba6'); }
    city(g, 5, 70, ['#d3bd9c', '#c3ab8e', '#dccaa6', '#f3dfae'], { w: [12, 14], h: [10, 22], lit: 0.2, gap: 14 });
  });
  lay(f, e, 'sp-mid', 400, 50, 90, 0.26, g => {
    const B = 90;
    // 뒤쪽 연구동
    glass(g, 316, 22, 72, 68, 8, 5, 31); for (let a = 320; a < 386; a += 9) g.r(a, 22, 2, 62, SP.f); g.r(330, 16, 20, 6, '#cdbfa5').r(330, 16, 20, 1, SP.f).r(360, 18, 12, 4, '#b8aa93');
    // 간판이 있는 연구동
    glass(g, 8, 37, 168, 53, 10, 6, 11); g.r(8, 18, 168, 19, '#fbf1d8').r(8, 18, 168, 1, '#fffbe9').r(8, 35, 168, 2, '#c9b998').r(172, 18, 4, 19, '#d9cbab');
    txt(g, 'LG', 24, 21, '#b3264c'); txt(g, 'LG', 25, 21, '#b3264c'); txt(g, '사이언스 파크', 42, 21, '#514a5c');
    g.r(40, 11, 26, 7, '#cdbfa5').r(40, 11, 26, 1, SP.f).r(120, 13, 16, 5, '#b8aa93'); for (let i = 0; i < 6; i++) g.r(44 + i * 4, 13, 2, 3, '#a89a83');
    // 구름다리와 둘째 동
    g.r(176, 52, 24, 12, SP.F).r(176, 52, 24, 2, SP.f).r(176, 62, 24, 2, SP.f); for (let i = 0; i < 6; i++) g.r(177 + i * 4, 55, 3, 6, i % 3 ? SP.m : SP.s);
    glass(g, 200, 34, 104, 56, 11, 7, 23); g.r(200, 28, 104, 6, '#f3e7cc').r(200, 33, 104, 1, '#c9b998').r(214, 21, 30, 7, '#cdbfa5').r(214, 21, 30, 1, SP.f);
    // 1층 로비
    for (const [x, w] of [[8, 168], [200, 104], [316, 72]]) { g.r(x, B - 13, w, 13, '#6a7f88').r(x, B - 14, w, 2, SP.f); for (let a = x + 4; a < x + w - 4; a += 14) g.r(a, B - 12, 3, 12, SP.f).r(a + 2, B - 12, 1, 12, SP.F); g.rd(x, B - 12, w, 5, '#f6dca0', 0.35); }
    hedge(g, 0, 400, B, 5, ['#7e9162', '#93a56c', '#b3bd7c'], 3); g.r(0, B - 1, 400, 1, '#8b8a68');
  });
  lay(f, e, 'sp-near', 352, 48, 93, 0.62, g => {
    const L = ['#5f8050', '#7c9c56', '#a8b964', '#8a6a52', '#6e5246'], B = 93;
    [[24, 15], [104, 13], [190, 16], [274, 14]].forEach(([x, r], i) => { tree(g, x, B, r, L, 40 + i, 15); g.r(x - 7, B - 3, 15, 3, '#cbb698').r(x - 7, B - 3, 15, 1, '#e8d8b8'); });
    for (const x of [64, 234]) g.r(x, B - 52, 2, 52, '#7d7a86').r(x + 1, B - 52, 1, 52, '#5f5d6e').r(x - 6, B - 53, 10, 2, '#6b6978').r(x - 6, B - 51, 6, 2, '#fff0c0');
    // 지하철역 안내 기둥
    g.r(145, B - 34, 2, 34, '#77747f').r(118, B - 48, 56, 15, '#4c5b78').r(118, B - 48, 56, 1, '#7386a6').r(118, B - 35, 56, 2, '#c99b3e'); txt(g, '마곡나루역', 121, B - 46, '#f4ead2');
    g.r(304, B - 9, 26, 2, '#a9744e').r(304, B - 14, 26, 3, '#b98558').r(306, B - 7, 2, 7, '#6b6978').r(325, B - 7, 2, 7, '#6b6978'); // 벤치
  });
  lay(f, e, 'sp-gr', 96, GY, 41, 1, g => {
    g.r(0, 0, 96, 41, '#c9b494').r(0, 0, 96, 2, '#eadbbb').r(0, 2, 96, 1, '#a8937a'); let y = 3, n = 0;
    for (const h of [3, 4, 5, 6, 7]) { for (let a = 0; a < 96; a += 12) { const u = (a / 12 + n) & 1; g.r(a + (n & 1) * 6, y, 11, h - 1, u ? '#d6c3a1' : '#cdb896').r(a + (n & 1) * 6, y, 11, 1, u ? '#e2d1b0' : '#d8c5a3'); } g.r(0, y + h - 1, 96, 1, '#b39e80'); y += h; n++; }
    g.r(0, 28, 96, 3, '#eadbbb').r(0, 31, 96, 2, '#9c8a7c').r(0, 33, 96, 8, '#8d8690'); for (let i = 0; i < 6; i++) g.r(i * 16 + 15, 28, 1, 3, '#b8a489'); g.rd(0, 33, 96, 3, '#7a7382', 0.5);
  });
}

function hanriver(f, e) {
  const HZ = 101;
  still(f, e, 'hr-sky', 0, HZ + 1, g => {
    const x = F(g.w * 0.62), y = HZ - 7;
    g.bands(0, HZ, ['#3a2b66', '#5c2f74', '#8b3a78', '#bd4a6c', '#e4645a', '#f68b4c', '#fdb552', '#ffdb78'], 0.36); stars(g, 8, 10, 26, ['#a57ac0', '#c79ac8']);
    g.glow(x, y, 58, '#ffc061', 0.55).glow(x, y, 34, '#ffe08a', 0.8).e(x, y, 19, 19, '#fff0a8').e(x, y, 17, 17, '#fffbdc'); for (let i = 0; i < 4; i++) g.r(x - 19, y + 1 + i * 2, 38, 1, i & 1 ? '#ffd46e' : '#ffe59a');
  });
  lay(f, e, 'hr-cl', 360, 10, 78, 0.03, g => { const a = '#f27c5c', b = '#7c3a7a', d = '#ffb066'; [[10, 14, 90], [140, 6, 60], [220, 26, 110], [60, 38, 70], [300, 44, 80], [170, 56, 100]].forEach(([x, y, w], i) => g.r(x + 8, y - 1, w * 0.5, 1, b).r(x, y, w, 2, b).r(x + 10, y + 2, w - 26, 1, i > 2 ? d : a).r(x - 4, y + 2, 12, 1, b).rd(x + w, y, 14, 2, b, 0.5)); });
  lay(f, e, 'hr-far', 384, 46, 56, 0.06, g => {
    const c = '#8a3f66', k = '#743660', q = rnd(6), B = 56;
    for (let x = 210; x < 360; x++) { const u = (x - 285) / 75, h = 20 * (1 - u * u) + Math.sin(x * 0.5) * 0.7; g.r(x, B - h, 1, h, '#934668'); } // 남산과 탑
    g.r(284, B - 35, 2, 16, c).r(281, B - 38, 8, 5, c).r(282, B - 39, 6, 1, '#f59a62').r(284, B - 52, 2, 14, c).p(284, B - 53, '#ff6a5a').r(283, B - 33, 4, 2, k);
    city(g, 17, B, [c, k, '#9a4c6c', '#ffc46a', '#ffdf94'], { w: [9, 9], h: [7, 14], lit: 0.22, gap: 5 });
    for (let y = 0; y < 46; y++) { const t = y < 30 ? 0 : (y - 30) * 0.16; g.r(96 - t, B - 46 + y, 13 + t * 2, 1, '#b5633f').r(96 - t, B - 46 + y, 5, 1, '#e8934c').r(99 - t, B - 46 + y, 2, 1, '#ffc46a'); if (y % 3 === 2) g.r(96 - t, B - 46 + y, 13 + t * 2, 1, '#8f4550'); } // 63빌딩
    g.r(98, B - 48, 9, 2, '#8f4550');
    for (let i = 0; i < 5; i++) { const x = 118 + i * 13; g.r(x, B - 24, 9, 24, k).r(x, B - 24, 3, 24, c); for (let y = 3; y < 22; y += 3) for (let a = 1; a < 8; a += 2) if (q() < 0.35) g.p(x + a, B - 24 + y, '#ffc46a'); }
  });
  still(f, e, 'hr-wat', HZ, 40, g => {
    const q = rnd(3), x = F(g.w * 0.62); g.bands(0, 40, ['#ffc46c', '#f08a58', '#c95a68', '#96467a', '#6c3a7c'], 0.2); g.r(0, 0, g.w, 1, '#b5506a');
    for (let i = 0; i < g.w * 0.9; i++) { const y = 1 + F(q() * q() * 38), w = 2 + F(q() * (3 + y * 0.3)); g.r(F(q() * g.w), y, w, 1, y < 12 ? '#e0746a' : q() < 0.5 ? '#8a4278' : '#b35476'); }
    for (let y = 1; y < 36; y++) { const w = 14 - y * 0.2 + q() * 8, o = q() * 6 - 3; if (q() < 0.86) g.r(x - w / 2 + o, y, w, 1, y < 16 ? '#fff0a8' : '#ffc46c'); }
  });
  { const c = f.c, k = F(e.t * 5); for (let i = 0; i < f.w / 5; i++) { const h = ((i * 7919 + k * 104729 * ((i % 3) + 1)) >>> 0) % 9973, x = (i * 5 + h) % f.w, near = Math.abs(x - f.w * 0.62) < 26; c.fillStyle = near ? '#fffbdc' : i & 1 ? '#ffb077' : '#f58a6a'; c.fillRect(x, HZ + 2 + h % 30, near ? 4 : 2 + (h % 3), 1); } } // 물비늘
  lay(f, e, 'hr-br', 320, 54, 76, 0.2, g => { // 붉은 아치 다리
    const D = 34, a = '#c23d4c', A = '#ee7a58', k = '#7d2b52', d = '#5b2a56', cx = 112, rw = 78, rise = 30;
    for (let i = -rw; i <= rw; i++) { const u = i / rw, y = F(D - rise * (1 - u * u)), v = F(D - (rise - 9) * (1 - u * u)); if (i % 9 === 0) { g.r(cx + i, y + 2, 1, D - y - 2, k); if (Math.abs(i) < rw - 8) g.l(cx + i, y + 2, cx + i + 5, v, k); } if (Math.abs(i) < rw - 6) g.r(cx + i, v, 1, 2, k); g.r(cx + i, y, 1, 3, a).p(cx + i, y, A); }
    g.r(0, D, 320, 2, '#f09a68').r(0, D + 2, 320, 4, a).r(0, D + 6, 320, 2, d); for (let x = 0; x < 320; x += 6) g.p(x, D - 2, '#a8506a').p(x, D - 1, '#a8506a'); g.r(0, D - 3, 320, 1, '#a8506a');
    for (const x of [26, 190, 258]) { g.r(x, D + 8, 12, 30, d).r(x, D + 8, 3, 30, '#8d3f62').r(x - 2, D + 8, 16, 3, '#73345a').r(x - 3, D + 34, 18, 4, '#48234e'); for (let y = 0; y < 8; y++) g.r(x - 2 + (y & 1) * 2, D + 39 + y, 14 - y, 1, y & 1 ? '#5b2a56' : '#7a3a66'); }
    for (let x = 206; x < 320; x += 38) g.r(x, D - 16, 1, 16, '#73345a').r(x, D - 16, 5, 1, '#73345a').r(x + 3, D - 15, 3, 1, '#ffe59a');
  });
  { const c = f.c, o = F(e.scroll * 0.1), m = f.w + 20; for (let i = 0; i < 9; i++) { const x = ((i * 47 + e.t * (i & 1 ? 26 : -20) - o) % m + m) % m - 10; c.fillStyle = i & 1 ? '#fff3c0' : '#ff5a4a'; c.fillRect(F(x), 86, 2, 1); } } // 다리 위 차 불빛
  lay(f, e, 'hr-near', 384, 70, 71, 0.6, g => {
    const B = 71, q = rnd(21), L = ['#4c3a52', '#6b4a56', '#b56c4e', '#4a3448', '#3c2a40'];
    for (let x = 0; x < 384; x++) { const h = F(9 + Math.sin(x / 384 * 6.283 * 3) * 2); g.r(x, B - h, 1, h, '#5a4c52').p(x, B - h, '#c98a50').p(x, B - h + 1, (x * 7) % 3 ? '#8a6a4c' : '#c98a50'); }
    for (let i = 0; i < 170; i++) { const x = q() * 384, h = 3 + q() * 4; g.l(x, B - 8, x + 1, B - 8 - h, q() < 0.4 ? '#c98a50' : '#70585a'); }
    for (const [x, n] of [[40, 9], [160, 11], [330, 8]]) for (let i = 0; i < n; i++) { const a = x + i * 3 + q() * 2, h = 18 + q() * 12; g.l(a, B - 6, a + 4, B - 6 - h, '#6d4e58').e(a + 4.5, B - 8 - h, 1.8, 4, i & 1 ? '#f0b070' : '#cf8456'); } // 갈대
    tree(g, 112, B, 15, L, 51, 12); tree(g, 266, B, 13, L, 52, 12);
    g.r(217, B - 34, 2, 34, '#4a3448').r(196, B - 46, 44, 15, '#3f5a6c').r(196, B - 46, 44, 1, '#7c93a0').r(196, B - 32, 44, 1, '#2d4255'); txt(g, '한강공원', 199, B - 44, '#ffe9c0');
    for (const x of [10, 300]) g.r(x, B - 50, 2, 50, '#46324a').r(x - 3, B - 54, 8, 5, '#46324a').r(x - 2, B - 53, 6, 3, '#ffe59a');
  });
  lay(f, e, 'hr-gr', 96, GY, 41, 1, g => { // 자전거길
    g.r(0, 0, 96, 41, '#8a5f68').r(0, 0, 96, 1, '#c98a50').r(0, 1, 96, 2, '#54414e').r(0, 3, 96, 2, '#f1c39a').r(0, 5, 96, 1, '#6e4a5a'); speck(g, 9, 150, 6, 32, '#7a5260', '#9a6c70'); g.rd(0, 6, 96, 3, '#774f5e', 0.5);
    g.r(8, 19, 40, 2, '#f7cf86').r(8, 21, 40, 1, '#6e4a5a').r(0, 33, 96, 2, '#f1c39a').r(0, 35, 96, 6, '#4b3c4a'); for (let i = 0; i < 96; i++) g.r(i, 35 - ((i * 7) % 3), 1, 3, (i * 5) % 4 ? '#6b554e' : '#a5764c');
  });
}

const CARS = [['#8a4c5a', '#b36a6c'], ['#5a6c96', '#8296bc'], ['#8c8798', '#b9b4c2'], ['#4a5a5c', '#6f8684']];
const car = (n, flip) => spr('car' + n + flip, () => {
  const g = new G(40, 24), [c, l] = CARS[n % 4];
  if (n === 4) { g.r(2, 4, 26, 14, '#8d8aa0').r(2, 4, 26, 1, '#bab7c8').r(2, 16, 26, 2, '#6a6782').r(29, 8, 8, 10, '#a8654c').r(31, 9, 5, 4, '#a9c4d8').r(36, 14, 2, 2, '#fff6c8').r(1, 14, 1, 3, '#ff4a3a'); for (const x of [7, 14, 32]) g.e(x, 19, 2.6, 2.6, '#1f1d33').r(x - 1, 18, 1, 1, '#7a7890'); }
  else { g.poly([[10, 12], [14, 7], [24, 7], [29, 12]], l).r(3, 12, 33, 6, c).r(3, 12, 33, 1, l).r(4, 11, 30, 1, c).r(15, 8, 4, 4, '#b9c9dc').r(20, 8, 4, 4, '#b9c9dc').r(25, 10, 2, 2, '#b9c9dc').r(34, 13, 2, 2, '#fff6c8').r(3, 13, 2, 2, '#ff4a3a').r(3, 17, 33, 1, '#2a2842'); for (const x of [10, 28]) g.e(x, 18, 2.8, 2.8, '#1f1d33').r(x - 1, 17, 1, 1, '#8a88a0'); }
  return flip ? new G(40, 24).b(g, 0, 0, true) : g;
});
const beam = flip => spr('beam' + flip, () => { const g = new G(26, 9); for (let x = 0; x < 26; x++) for (let y = 0; y < 9; y++) { const u = flip ? 25 - x : x; if (Math.abs(y - 4) <= 1 + u * 0.13 && (1 - u / 26) * 0.75 > th(x, y)) g.p(x, y, '#ffe9a8'); } return g; });
// 가로등 불빛: 디더링으로 찍은 원뿔
const cone = (key, w, h, spread, k, c, gc, gr) => spr(key, () => { const g = new G(w, h), m = w / 2; g.glow(m, 4, gr, gc, 0.78); for (let y = 3; y < h; y++) for (let a = -y * spread; a < y * spread; a++) if ((1 - y / (h * 1.2)) * k > th(F(m + a), y)) g.p(m + a, y, c); return g; });
const repeat = (f, e, x0, w, par, fn) => { const o = F(e.scroll * par / 2) % w; for (let x = x0 - o - w; x < f.w + 90; x += w) if (x > -90) fn(x); };

function highway(f, e) {
  still(f, e, 'hw-sky', 0, 122, g => { g.bands(0, 116, ['#1d2350', '#2a2d62', '#403a78', '#5e4787', '#86548a', '#b86882', '#e58c72', '#f7b26c'], 0.38); stars(g, 12, F(g.w / 8), 46, ['#8f94cf', '#c8c9ee', '#6a6eb0']); g.r(0, 116, g.w, 6, '#b86882'); });
  lay(f, e, 'hw-cl', 320, 40, 60, 0.03, g => { streak(g, 20, 20, 80, '#54407c', '#c06a80'); streak(g, 150, 34, 110, '#6a487e', '#e08a74'); streak(g, 250, 12, 60, '#463a74', '#8a5688'); streak(g, 70, 46, 90, '#8a5080', '#f2a070'); });
  lay(f, e, 'hw-mt', 384, 66, 50, 0.05, g => { for (let x = 0; x < 384; x++) { const p = x / 384 * 6.283, h = F(24 + Math.sin(p * 2) * 8 + Math.sin(p * 5 + 2) * 5 + Math.sin(p * 13) * 1.5), k = F(13 + Math.sin(p * 3 + 1) * 6 + Math.sin(p * 7) * 3); g.r(x, 50 - h, 1, h, '#5c4478').r(x, 50 - k, 1, k, '#453a6c'); } });
  lay(f, e, 'hw-apt', 400, 62, 58, 0.14, g => { // 동 번호가 적힌 아파트 단지
    const q = rnd(77);
    for (const [x, w, h, no] of [[6, 26, 46, '101'], [36, 26, 50, '102'], [70, 22, 38, '103'], [132, 30, 44, ''], [168, 24, 52, '7'], [196, 26, 40, '8'], [262, 28, 48, '201'], [294, 28, 54, '202'], [326, 28, 46, '203'], [366, 22, 34, '']]) {
      const y = 58 - h; g.r(x, y, w, h, '#4a4472').r(x + w - 5, y, 5, h, '#3b3862').r(x + 2, y - 2, 5, 2, '#4a4472').r(x, y, w, 1, '#665a88');
      for (let b = y + 12; b < 56; b += 4) for (let a = x + 2; a < x + w - 7; a += 4) g.r(a, b, 3, 2, q() < 0.34 ? (q() < 0.3 ? '#ffe3a0' : '#e8a866') : '#3d3a66');
      [...no].forEach((ch, i) => ASC[ch].forEach((r, j) => [...r].forEach((k, n) => k === '#' && g.p(x + 2 + i * 6 + n, y + 2 + j, '#8d80a8'))));
    }
  });
  lay(f, e, 'hw-wall', 432, 30, 96, 0.38, g => {
    const B = 96; g.r(0, B - 26, 432, 26, '#4d5680'); // 방음벽
    for (let x = 0; x < 432; x += 24) { g.r(x + 2, B - 25, 22, 10, '#6d77a0').rd(x + 2, B - 25, 22, 10, '#7f86ac', 0.35).l(x + 4, B - 17, x + 10, B - 24, '#9aa0c0').l(x + 7, B - 17, x + 13, B - 24, '#9aa0c0'); for (let y = B - 14; y < B; y += 3) g.r(x + 2, y, 22, 2, '#56608c').r(x + 2, y, 22, 1, '#67719c'); g.r(x, B - 28, 2, 28, '#3a4168').r(x, B - 28, 1, 28, '#7a83aa'); }
    g.r(0, B - 27, 432, 1, '#8890b4');
    const sign = (x, y, w, h, c, l) => g.r(x + 6, y + h, 3, B - 26 - y - h, '#6a7094').r(x + w - 9, y + h, 3, B - 26 - y - h, '#6a7094').r(x + 1, y, w - 2, h, c).r(x, y + 1, w, h - 2, c).rd(x + 2, y + 2, w - 4, 4, l, 0.5).r(x + 3, y + 1, w - 6, 1, '#e6f2e4').r(x + 3, y + h - 2, w - 6, 1, '#e6f2e4').r(x + 1, y + 3, 1, h - 6, '#e6f2e4').r(x + w - 2, y + 3, 1, h - 6, '#e6f2e4').p(x + 2, y + 2, '#e6f2e4').p(x + w - 3, y + 2, '#e6f2e4').p(x + 2, y + h - 3, '#e6f2e4').p(x + w - 3, y + h - 3, '#e6f2e4');
    sign(120, 16, 76, 34, '#1f7d58', '#2f9a6c'); txt(g, '집', 128, 21, '#ffffff'); txt(g, '12km', 163, 21, '#ffffff'); txt(g, '침대', 128, 34, '#ffffff'); txt(g, '12km', 163, 34, '#ffffff');
    sign(330, 20, 62, 32, '#2b5aa0', '#3f74bc'); txt(g, '졸음쉼터', 341, 25, '#ffffff'); txt(g, '2km', 341, 37, '#ffe27a'); g.s(['..#..', '..#..', '#.#.#', '.###.', '..#..'], 372, 41, { '#': '#ffe27a' });
    for (const x of [48, 264]) g.r(x, 12, 2, B - 14, '#7a7ea6').r(x + 1, 12, 1, B - 14, '#565a84').r(x - 12, 10, 14, 2, '#7a7ea6').r(x - 16, 11, 8, 2, '#8e92b4').r(x - 15, 13, 6, 1, '#fff6d0');
  });
  for (const x0 of [36, 252]) repeat(f, e, x0, 432, 0.38, x => put(f, cone('hw-cone', 60, 74, 0.36, 0.34, '#ffdc98', '#ffe6a0', 14), x - 30, 40));
  still(f, e, 'hw-road', 125, 15, g => { g.r(0, 0, g.w, 15, '#3c3c60').r(0, 0, g.w, 1, '#2c2c4c').rd(0, 1, g.w, 3, '#2c2c4c', 0.5); });
  { const c = f.c, o = F(e.scroll * 0.4 / 2); c.fillStyle = '#a7a3b8'; for (let x = -(o % 28); x < f.w; x += 28) c.fillRect(x, 131, 12, 1);
    const span = f.w + 130; for (let i = 0; i < 6; i++) { const flip = i % 2 === 0, sp = flip ? -58 - i * 5 : 26 + i * 7, x = F((((i * 97 + e.t * sp - o) % span) + span) % span) - 70, y = flip ? 112 : 117; put(f, beam(flip), flip ? x - 24 : x + 36, y + 10); put(f, car([0, 4, 2, 1, 3, 4][i], flip), x, y); c.fillStyle = '#ff5a48'; for (let k = 0; k < 5; k++) c.fillRect(flip ? x + 38 + k * 3 : x - 2 - k * 3, y + 14, 2, 1); } }
  lay(f, e, 'hw-rail', 96, 126, 15, 0.86, g => { for (const x of [10, 58]) g.r(x, 3, 4, 12, '#6f7699').r(x + 3, 3, 1, 12, '#4b5178').r(x, 8, 4, 2, '#ffb547'); g.r(0, 3, 96, 2, '#b4bad2').r(0, 5, 96, 1, '#7e86a8').r(0, 6, 96, 2, '#9aa2c0').r(0, 8, 96, 1, '#565d84'); });
  lay(f, e, 'hw-gr', 128, GY, 41, 1, g => {
    g.r(0, 0, 128, 41, '#46486c').r(0, 0, 128, 1, '#7076a0').r(0, 1, 128, 2, '#383a5a'); speck(g, 4, 260, 4, 41, '#3d3f60', '#54567c'); g.rd(0, 3, 128, 3, '#3a3c5c', 0.5);
    g.r(0, 22, 128, 3, '#d9d5dc').r(0, 25, 128, 1, '#33355a'); for (let x = 4; x < 128; x += 8) g.r(x, 27, 4, 2, '#383a5c'); g.r(0, 31, 128, 10, '#3c3e60').r(20, 36, 56, 3, '#c9b47c').l(96, 8, 104, 13, '#383a5a').l(104, 13, 112, 12, '#383a5a');
  });
}

/* 다세대 빌라: 필로티 주차장, 에어컨 실외기, 불 켜진 창 */
const win = (g, x, y, w, h, q, lit, fr = '#c9b8b4') => {
  const on = q() < lit, c = on ? (q() < 0.35 ? '#ffe7a6' : '#ffbe62') : '#2c2f58'; g.r(x - 1, y - 1, w + 2, h + 2, fr).r(x, y, w, h, c);
  if (on) { g.r(x, y, w, 2, '#e8924a').r(x, y + 2, 2, h - 2, '#e8924a'); if (q() < 0.4) g.r(x + w - 3, y + 2, 3, h - 2, '#f0a658'); } else g.l(x + 1, y + h - 2, x + 4, y + 1, '#454a7c');
  g.r(x + (w >> 1), y, 1, h, fr).r(x - 1, y + h + 1, w + 2, 1, '#2a2444');
};
const villa = (g, x, B, w, fl, p, seed) => {
  const q = rnd(seed), fh = 17, h = fl * fh + 13, y = B - h; g.r(x, y, w, h, p[0]); for (let b = y + 2; b < B - 13; b += 2) for (let a = x + ((b >> 1) & 1) * 2; a < x + w; a += 4) g.p(a, b, p[1]);
  g.r(x + w - 4, y, 4, h, p[1]).r(x - 1, y - 2, w + 2, 3, p[2]).r(x - 1, y + 1, w + 2, 1, '#241f40');
  for (let k = 0; k < fl; k++) { const fy = y + 4 + k * fh; let a = x + 5; while (a + 11 < x + w - 4) { const ww = q() < 0.4 && a + 16 < x + w - 4 ? 15 : 10; win(g, a, fy, ww, 9, q, 0.55); if (q() < 0.35) g.r(a + 1, fy + 10, 8, 4, '#b9b4c8').r(a + 1, fy + 10, 8, 1, '#dcd8e4').r(a + 3, fy + 11, 2, 2, '#6a6684'); a += ww + 6; } g.r(x, fy + 14, w, 1, p[2]); }
  g.r(x, B - 13, w, 13, '#231f40'); for (let a = x; a < x + w - 3; a += F((w - 4) / 3)) g.r(a, B - 13, 4, 13, p[2]).r(a + 3, B - 13, 1, 13, '#4a4262'); g.r(x, B - 14, w, 2, p[2]).rd(x + 4, B - 12, w - 8, 3, '#8a6a50', 0.4);
};

function home(f, e) {
  still(f, e, 'hm-sky', 0, GY, g => { const x = F(g.w * 0.16) + 20; g.bands(0, 132, ['#151a42', '#1e2454', '#2b2f68', '#403a7c', '#5b4788', '#84548a'], 0.4); stars(g, 31, F(g.w / 5), 66, ['#7f88cc', '#c9cdf4', '#5d66a8', '#a6aee4']); g.e(x, 34, 6, 6, '#fff3c4').e(x + 3, 32.5, 5.4, 5.4, '#1e2454'); });
  lay(f, e, 'hm-far', 360, 62, 78, 0.08, g => { // 언덕 동네
    const q = rnd(14); for (let row = 0; row < 4; row++) { let x = -4; while (x < 356) { const w = 14 + F(q() * 12), h = F(Math.sin((x + 40) / 360 * 6.283) * 12 + 36 - row * 11 + q() * 5), y = 78 - h, c = ['#3b3770', '#37346a', '#322f62', '#2d2b5a'][row]; g.r(x, y, w, h, c).r(x, y, w, 1, '#514a86'); if (q() < 0.4) g.poly([[x - 1, y], [x + w / 2, y - 5], [x + w + 1, y]], c); for (let b = y + 3; b < 78; b += 6) for (let a = x + 2; a < x + w - 3; a += 5) if (q() < 0.34) g.r(a, b, 2, 2, q() < 0.5 ? '#f2b466' : '#c98a5a'); x += w; } }
  });
  lay(f, e, 'hm-mid', 416, 44, 96, 0.3, g => {
    const B = 96, BR = ['#7c4650', '#6b3b48', '#b08a86'], ST = ['#6c668c', '#5f5a80', '#a39cba'], OC = ['#8c6a5e', '#7a5a54', '#c0a090'];
    villa(g, 4, B, 78, 3, BR, 5); villa(g, 92, B, 62, 4, ST, 6); villa(g, 166, B, 84, 3, OC, 7); villa(g, 262, B, 66, 4, BR, 8); villa(g, 338, B, 70, 3, ST, 9);
    const tank = (x, y, c, l) => g.r(x, y - 11, 14, 9, c).e(x + 7, y - 11, 7, 2.5, l).r(x, y - 8, 14, 1, l).r(x, y - 5, 14, 1, l).r(x + 1, y - 2, 2, 2, '#4a4262').r(x + 11, y - 2, 2, 2, '#4a4262'); tank(52, 30, '#3a6c9c', '#6a9ac0'); tank(106, 13, '#b08a3c', '#e0bc62'); tank(350, 30, '#3a6c9c', '#6a9ac0');
    g.r(204, 14, 34, 16, '#5a4f74').r(202, 12, 38, 3, '#7d7096'); win(g, 209, 18, 9, 7, () => 0.1, 1); g.r(225, 18, 7, 12, '#3a3458'); // 옥탑방과 빨래
    g.r(176, 18, 1, 12, '#8a86a4').r(194, 18, 1, 12, '#8a86a4').r(176, 19, 19, 1, '#8a86a4').r(179, 20, 4, 6, '#c9c2d8').r(186, 20, 5, 7, '#c96a6a').r(290, 2, 1, 12, '#8a86a4').r(286, 4, 9, 1, '#8a86a4').r(287, 7, 7, 1, '#8a86a4');
  });
  lay(f, e, 'hm-near', 448, 52, 89, 0.6, g => {
    const B = 89, x = 40, q = rnd(88), it = ['#e8785a', '#5aa6d8', '#f0c04a', '#7cc070', '#d88ac0', '#b9d4d0']; // 편의점
    g.r(x, B - 46, 112, 46, '#4a4668').r(x, B - 44, 112, 15, '#f4f1e4').r(x, B - 44, 112, 3, '#f08a3c').r(x, B - 32, 112, 3, '#2fa08c').r(x, B - 29, 112, 1, '#2a2444'); txt(g, '24시 편의점', x + 30, B - 42, '#22705f'); g.s(['.##.', '####', '####', '.##.'], x + 18, B - 39, { '#': '#f08a3c' });
    g.r(x + 3, B - 27, 106, 27, '#e6f5ea').r(x + 3, B - 27, 106, 2, '#ffffff'); for (let s = 0; s < 3; s++) { for (let a = 0; a < 42; a++) if (a % 3 < 2) g.r(x + 6 + a, B - 21 + s * 6, 1, 4, it[F(a / 3 + s * 2) % 6]); g.r(x + 5, B - 17 + s * 6, 44, 1, '#a9c4bc'); }
    g.r(x + 52, B - 27, 2, 27, '#8fa8a4').r(x + 56, B - 24, 22, 24, '#cfeee4').r(x + 66, B - 24, 1, 24, '#8fa8a4').r(x + 64, B - 14, 1, 5, '#5a7a78').r(x + 69, B - 14, 1, 5, '#5a7a78').r(x + 78, B - 27, 2, 27, '#8fa8a4').r(x + 84, B - 18, 22, 8, '#f0c04a').r(x + 84, B - 10, 22, 10, '#5aa6a0').r(x + 86, B - 24, 10, 5, '#ffffff').r(x + 100, B - 8, 9, 8, '#c85a50').r(x + 101, B - 12, 7, 4, '#e8e4ea');
    // 담장, 대문, 감나무
    g.r(176, B - 22, 108, 22, '#5c4658'); for (let b = 0; b < 20; b += 4) for (let a = 0; a < 108; a += 8) g.r(176 + a + (b & 4 ? 4 : 0), B - 20 + b, 7, 3, (a * 3 + b * 5) % 7 < 3 ? '#6c5262' : '#65505e');
    g.r(174, B - 24, 112, 3, '#8c7484').r(206, B - 34, 28, 34, '#3a5a68').r(204, B - 37, 32, 4, '#8c7484').r(209, B - 30, 10, 26, '#4c7482').r(221, B - 30, 10, 26, '#4c7482').r(218, B - 16, 1, 4, '#e8c46a').r(222, B - 16, 1, 4, '#e8c46a').r(216, B - 41, 8, 3, '#ffe7a6');
    tree(g, 262, B - 10, 14, ['#3a3c58', '#4c5260', '#6a6a5c', '#4a3a4c', '#3a2c40'], 61, 16); for (const [a, b] of [[254, -42], [266, -46], [271, -36], [258, -34], [263, -40]]) g.r(a, B + b, 3, 3, '#e87a3a').p(a, B + b, '#ffb060');
    for (const [a, w, n, c, l] of [[304, 62, '행복분식', '#b8453e', '#fff0d0'], [372, 56, '세탁소', '#33619c', '#e8f2ff']]) g.r(a, B - 40, w, 40, '#55496a').r(a + 2, B - 38, w - 4, 14, c).r(a + 2, B - 38, w - 4, 1, '#f0d8c0').r(a + 4, B - 20, w - 22, 14, '#ffc670').r(a + 4, B - 20, w - 22, 2, '#e8924a').r(a + 4 + F((w - 22) / 2), B - 20, 1, 14, '#6a4c50').r(a + w - 16, B - 21, 12, 21, '#f0a658').r(a + w - 15, B - 20, 10, 8, '#ffe7a6').r(a + w - 16, B - 1, 12, 1, '#6a4c50'), txt(g, n, a + F((w - tw(n)) / 2), B - 36, l);
  });
  repeat(f, e, 235, 288, 1, x => put(f, cone('hm-cone', 96, 84, 0.5, 0.26, '#ffcf70', '#ffdc80', 15), x - 48, 58));
  lay(f, e, 'hm-pole', 288, 14, 128, 1, g => { // 전봇대와 얽힌 전선
    const B = 128, x = 250; const wire = (y0, sag, c) => { for (let i = 0; i < 288; i++) { const u = i / 287 * 2 - 1; g.p(x + 2 + i, y0 + sag * (1 - u * u), c); } }; wire(8, 13, '#27224a'); wire(10, 18, '#27224a'); wire(18, 15, '#2f2a54'); wire(21, 22, '#27224a');
    g.r(x, 2, 4, B - 2, '#6e6882').r(x + 3, 2, 1, B - 2, '#4a4462').r(x, 2, 1, B - 2, '#8c869e'); for (let i = 0; i < 5; i++) g.r(x, B - 22 + i * 3, 4, 2, i & 1 ? '#2a2444' : '#f0c04a'); g.r(x - 12, 10, 28, 2, '#5a546e').r(x - 9, 18, 22, 2, '#5a546e'); for (const a of [-11, -5, 8, 14]) g.r(x + a, 7, 2, 3, '#c9c2d8');
    g.r(x + 5, 24, 9, 14, '#7d7892').r(x + 5, 24, 9, 1, '#a9a4ba').r(x + 12, 25, 2, 13, '#5a546e').r(x + 4, 28, 2, 2, '#4a4462').r(x - 16, 45, 17, 2, '#5a546e').r(x - 19, 44, 8, 3, '#8c869e').r(x - 18, 47, 6, 2, '#fff6c8');
  });
  lay(f, e, 'hm-gr', 288, GY, 41, 1, g => {
    g.r(0, 0, 288, 41, '#45416a').r(0, 0, 288, 2, '#6c6690').r(0, 2, 288, 1, '#302c52'); speck(g, 6, 420, 4, 41, '#3c3860', '#514c78'); for (let y = 3; y < 33; y++) for (let x = 170; x < 300; x++) { const d = 1 - Math.hypot((x - 235) / 60, (y - 12) / 16); if (d > 0 && Math.ceil(d * 4) / 4 * 0.75 > th(x, y)) g.p(x, y, d > 0.5 ? '#b08a66' : '#8a6c68'); }
    g.r(0, 33, 288, 2, '#7a749c').r(0, 35, 288, 6, '#353158').e(80, 17, 9, 3, '#383460').e(80, 17, 7, 2, '#575280'); for (let i = 0; i < 4; i++) g.r(75 + i * 3, 16, 1, 3, '#383460'); g.l(130, 9, 140, 14, '#38345c').l(140, 14, 138, 22, '#38345c').l(140, 14, 152, 16, '#38345c');
  });
}

const NEON = [['노래방', '#ff6ab0', '#ffd0e6'], ['호프', '#52e4ea', '#d8ffff'], ['24시', '#ffd75a', '#fff6c8']];
const neon = (n, lit) => spr('neon' + n + lit, () => {
  const [s, c, l] = NEON[n], w = tw(s), g = new G(w + 26, 34), k = lit ? c : '#3d4270';
  if (lit) for (let y = 0; y < 34; y++) for (let x = 0; x < w + 26; x++) { const d = 1 - Math.hypot(Math.max(0, 9 - x, x - (w + 16)), Math.max(0, 9 - y, y - 24)) / 10; if (d > 0 && d * 0.45 > th(x, y)) g.p(x, y, c); }
  g.r(8, 8, w + 10, 18, '#151833').r(9, 8, w + 8, 1, k).r(9, 25, w + 8, 1, k).r(8, 9, 1, 16, k).r(w + 17, 9, 1, 16, k); if (!lit) return txt(g, s, 13, 12, '#4a4f80');
  const t = new G(w + 2, 12); txt(t, s, 1, 1, l); return g.b(t.o(c), 12, 11);
});

function night(f, e) {
  still(f, e, 'nt-sky', 0, GY, g => {
    const x = F(g.w * 0.66), y = 46; g.bands(0, 130, ['#080b20', '#0c112e', '#121940', '#1b2254', '#272b66'], 0.4); stars(g, 61, F(g.w / 2.6), 96, ['#5a66b0', '#a9b4ee', '#3e4888', '#dfe5ff']);
    g.glow(x, y, 46, '#2c3878', 0.8).glow(x, y, 30, '#4a5aa0', 0.7).e(x, y, 18, 18, '#d3cfae').e(x - 1, y - 1, 16.6, 16.6, '#f8f2d0'); for (const [a, b, r] of [[-7, -4, 4], [5, 4, 5], [4, -9, 2.4], [-5, 8, 3], [10, -3, 2]]) g.e(x + a, y + b, r, r * 0.9, '#dcd4ac').e(x + a + 0.6, y + b + 0.6, r - 1, r * 0.9 - 1, '#e9e2bc');
  });
  { const c = f.c; for (let i = 0; i < 7; i++) if (F(e.t * 2 + i * 1.7) % 4 === 0) { c.fillStyle = '#ffffff'; const x = (i * 61 + 17) % f.w, y = 24 + (i * 29) % 50; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); } }
  lay(f, e, 'nt-cl', 360, 30, 50, 0.04, g => { streak(g, 30, 14, 90, '#1f2758', '#2c3670'); streak(g, 190, 32, 120, '#1f2758', '#2c3670'); streak(g, 300, 8, 50, '#1a2150'); });
  lay(f, e, 'nt-far', 384, 70, 70, 0.07, g => { city(g, 44, 70, ['#181e48', '#141940', '#1d2450', '#b88a58', '#6a78b0'], { w: [14, 18], h: [22, 34], lit: 0.035, gap: 4 }); });
  lay(f, e, 'nt-shop', 448, 50, 91, 0.55, g => {
    const B = 91, q = rnd(19); let x = 2;
    [['정육점', 62], ['', 66], ['부동산', 60], ['미용실', 64], ['', 58], ['열쇠', 50], ['', 60]].forEach(([n, w], i) => {
      const up = 18 + F(q() * 16), y = B - 46 - up, c = ['#262c58', '#222750', '#2b2f5e', '#24294f'][i % 4]; g.r(x, y, w, up + 46, c).r(x, y, w, 2, '#3a4278').r(x + w - 3, y, 3, up + 46, '#1c2046'); for (let a = x + 6; a < x + w - 14; a += 15) g.r(a, y + 6, 10, 9, '#3a4278').r(a + 1, y + 7, 8, 7, '#161a3a').l(a + 2, y + 12, a + 5, y + 8, '#2b3364'); if (i === 3) g.r(x + 22, y + 7, 8, 7, '#e8a860').r(x + 22, y + 7, 8, 2, '#b8784a').r(x + 26, y + 7, 1, 7, '#3a4278');
      g.r(x + 1, B - 46, w - 2, 16, '#1a1e42').r(x + 1, B - 46, w - 2, 1, '#454d86'); if (n) txt(g, n, x + F((w - tw(n)) / 2), B - 43, '#6c76ae');
      g.r(x + 3, B - 28, w - 6, 28, '#343b6c'); for (let b = B - 27; b < B; b += 3) g.r(x + 3, b, w - 6, 1, '#272d58').r(x + 3, b + 1, w - 6, 1, '#3e467c'); g.r(x + 3, B - 3, w - 6, 3, '#4a538a').r(x + (w >> 1) - 2, B - 3, 5, 1, '#8a94c4'); // 내린 셔터
      if (i % 3 === 1) g.r(x + 8, B - 20, 10, 8, '#c9c2b0').r(x + 10, B - 18, 6, 1, '#7a748c').r(x + 10, B - 16, 5, 1, '#7a748c');
      x += w + (i % 2 ? 6 : 2);
    });
  });
  [[97, 0], [287, 1], [404, 2]].forEach(([x0, n]) => repeat(f, e, x0, 448, 0.55, x => { const cv = neon(n, !(n === 0 && [0, 1, 4].includes(F(e.t * 9) % 23))); put(f, cv, x - (cv.width >> 1), 86); }));
  repeat(f, e, 219, 320, 1, x => put(f, cone('nt-cone', 90, 98, 0.4, 0.22, '#8494d8', '#b4c4ff', 12), x - 45, 42));
  lay(f, e, 'nt-st', 320, 34, 107, 1, g => { const B = 107; g.r(70, 20, 3, B - 20, '#454c7c').r(72, 20, 1, B - 20, '#2c3260').r(40, 20, 32, 2, '#454c7c').r(34, 14, 26, 10, '#1a1e40').r(34, 14, 26, 1, '#454c7c').e(39.5, 19, 3, 3, '#3a2038').e(47, 19, 3, 3, '#4a4030').e(54.5, 19, 3, 3, '#1c3a3c').r(230, 8, 2, B - 8, '#3c4374').r(231, 8, 1, B - 8, '#282e5a').r(220, 7, 12, 2, '#3c4374').r(216, 8, 7, 2, '#555d92').r(217, 10, 5, 1, '#dfe8ff').r(150, B - 14, 12, 14, '#2a3060').r(150, B - 14, 12, 2, '#454c7c').r(152, B - 10, 8, 2, '#6c76ae'); });
  if (F(e.t * 1.6) & 1) repeat(f, e, 47, 320, 1, x => put(f, spr('nt-y', () => new G(30, 30).glow(15, 15, 14, '#ffc24a', 0.55).e(15, 15, 3, 3, '#ffd75a').e(14.5, 14.5, 1.5, 1.5, '#fff6c8')), x - 15, 38));
  lay(f, e, 'nt-gr', 320, GY, 41, 1, g => {
    g.r(0, 0, 320, 41, '#232854').r(0, 0, 320, 2, '#4a538a').r(0, 2, 320, 1, '#161a3c'); speck(g, 5, 420, 4, 41, '#1d2148', '#2c3264'); for (let y = 3; y < 30; y++) for (let x = 160; x < 280; x++) { const d = 1 - Math.hypot((x - 219) / 54, (y - 11) / 15); if (d > 0 && Math.ceil(d * 4) / 4 * 0.6 > th(x, y)) g.p(x, y, d > 0.5 ? '#4e5a9a' : '#38427c'); }
    for (let i = 0; i < 5; i++) g.poly([[18 + i * 17, 8], [27 + i * 17, 8], [22 + i * 17, 30], [11 + i * 17, 30]], '#5d659a'); // 횡단보도
    g.e(140, 22, 22, 4, '#161a3e').e(141, 22, 20, 3, '#202860').rd(126, 20, 12, 4, '#ff6ab0', 0.5).rd(142, 20, 12, 4, '#52e4ea', 0.45).r(130, 20, 6, 1, '#ffd0e6').e(296, 27, 14, 3, '#161a3e').rd(288, 26, 12, 3, '#ffd75a', 0.4).r(0, 33, 320, 2, '#3f477c').r(0, 35, 320, 6, '#1a1e42');
  });
}
const ACT = { sciencepark, hanriver, highway, home, night };
const background = (f, e, act) => ACT[act](f, e);

// 맨 앞 풀숲과 시선 유도봉: 발밑보다 아래에만 놓는다
function foreground(f, e, act) {
  const y = 168;
  if (act === 'sciencepark') lay(f, e, 'sp-fg', 224, y, 12, 1.35, g => { for (const [x, w] of [[0, 74], [112, 60]]) { hedge(g, x, w, 12, 9, ['#4f6f48', '#6a8c4e', '#9cb45c'], x + 2); const q = rnd(x + 9); for (let i = 0; i < 9; i++) g.r(x + q() * w, 4 + q() * 5, 2, 2, i & 1 ? '#fff0d0' : '#f2907a'); } });
  if (act === 'hanriver') lay(f, e, 'hr-fg', 256, y - 10, 22, 1.35, g => { const q = rnd(71); for (const [x, n] of [[10, 22], [150, 16]]) for (let i = 0; i < n; i++) { const a = x + i * 2.6 + q() * 2, h = 10 + q() * 9; g.l(a, 22, a + 3, 22 - h, i % 3 ? '#3c2840' : '#5c3a4c'); if (i % 4 === 0) g.e(a + 3.5, 22 - h, 1.6, 3.4, '#b56c4e'); } });
  if (act === 'night' || act === 'home') lay(f, e, act + '-fg', 300, y + 2, 10, 1.35, g => { const c = act === 'home' ? ['#2c2850', '#3c3a64', '#56527c'] : ['#12163a', '#1a2048', '#2c3464']; hedge(g, 30, 46, 10, 7, c, 5); hedge(g, 190, 60, 10, 6, c, 6); });
  if (act === 'highway') lay(f, e, 'hw-fg', 240, y + 1, 11, 1.35, g => { for (const x of [20, 100, 180]) g.r(x, 2, 4, 9, '#e8743a').r(x, 4, 4, 2, '#fff0dc').r(x, 7, 4, 1, '#fff0dc').r(x + 3, 2, 1, 9, '#a84a34').r(x - 1, 10, 6, 1, '#2c2c4c'); });
}

/* ───────── 6. 탈것 ───────── */
const wheel = (k, r) => spr('whl' + k + r, () => { const g = new G(r * 2 + 4, r * 2 + 4), c = r + 2; g.e(c, c, r, r, '#34304c').e(c, c, r - 1.6, r - 1.6, '#8e96b8').e(c, c, r - 2.8, r - 2.8, '#5c6288'); for (let a = 0; a < 3; a++) { const q = a * Math.PI / 3 + k * Math.PI / 12; g.l(c - 0.5 - Math.cos(q) * (r - 3), c - 0.5 - Math.sin(q) * (r - 3), c - 0.5 + Math.cos(q) * (r - 3), c - 0.5 + Math.sin(q) * (r - 3), '#d5daec'); } return g.r(c - 1, c - 1, 2, 2, '#34304c').o(INK); });
// 다른 승객: 졸고 있는 뒷모습 실루엣
const rider = (g, x, y, c, h) => g.e(x + 5, y + 6, 4.5, 5, h).r(x + 4, y + 6, 5, 4, c).r(x, y + 11, 11, 5, '#4a5a8c').r(x + 1, y + 10, 9, 1, '#5d70a8');
const passenger = () => { const g = new G(19, 18); g.r(3, 14, 12, 4, '#fffaf0').r(3, 14, 3, 4, '#c9cde6').r(9, 14, 3, 4, '#ef3f46'); return g.b(head('happy'), 0, 0); };

const busBody = () => {
  const g = new G(112, 58), W = '#fff3da', w = '#d9c9b8', T = '#2fa6b4', t = '#1d7490', Y = '#ffcf3e', D = '#263056';
  g.poly([[4, 10], [8, 6], [98, 6], [103, 10], [106, 30], [107, 48], [4, 48]], W).r(8, 6, 90, 2, '#ffffff').r(5, 37, 102, 11, T).r(5, 45, 102, 3, t).r(4, 35, 103, 2, Y).r(4, 37, 103, 1, '#e0962a');
  g.r(9, 9, 46, 12, '#1d1a33').r(9, 9, 46, 1, '#4a456c'); txt(g, '통근버스', 12, 10, '#ffb52e'); g.r(60, 11, 24, 7, w).r(61, 12, 22, 2, W); // 전광판과 냉방기
  g.r(8, 21, 70, 14, D); // 창문 줄
  for (let i = 0; i < 4; i++) { const x = 9 + i * 17; g.r(x, 21, 16, 13, '#6db4d4').r(x, 21, 16, 3, '#9fdcec').l(x + 2, 32, x + 11, 22, '#b9ebf4').l(x + 4, 32, x + 13, 22, '#b9ebf4'); }
  rider(g, 11, 19 + 1, '#e0a07c', '#5a4058'); rider(g, 63, 20, '#e0a07c', '#3d3a5c');
  g.r(80, 20, 12, 27, D).r(81, 21, 5, 25, '#7fc2dc').r(87, 21, 4, 25, '#7fc2dc').r(81, 21, 10, 2, '#b9ebf4').r(86, 20, 1, 27, D).l(82, 40, 85, 30, '#b9ebf4'); // 문
  g.poly([[94, 13], [101, 13], [105, 34], [94, 34]], D).poly([[95, 14], [100, 14], [104, 33], [95, 33]], '#8fd0e4').l(96, 30, 100, 17, '#d7f5fa').l(98, 31, 101, 22, '#d7f5fa');
  g.r(103, 39, 4, 4, '#fff8d0').r(4, 39, 2, 4, '#ff5a48').r(104, 46, 4, 2, w); txt(g, '퇴근', 30, 37, '#ffffff'); g.s(['#....', '.#...', '..#..', '.#...', '#....'], 54, 40, { '#': Y }).s(['#....', '.#...', '..#..', '.#...', '#....'], 59, 40, { '#': Y });
  for (const x of [22, 88]) g.e(x, 50, 8, 8, '#14102a');
  for (let y = 49; y < 58; y++) for (let x = 0; x < 112; x++) g.p(x, y, 0);
  return g.o(INK);
};
const trainCar = nose => {
  const g = new G(112, 54), S = '#dfe3f0', s = '#a8aec8', Y = '#e8ac36', y = '#b87a22', D = '#263056';
  g.poly(nose ? [[2, 8], [90, 8], [98, 12], [106, 30], [107, 42], [2, 42]] : [[2, 8], [109, 8], [109, 42], [2, 42]], S).r(3, 8, nose ? 88 : 106, 2, '#ffffff').r(2, 32, 105, 4, Y).r(2, 35, 105, 1, y).r(2, 38, 105, 4, s);
  for (let x = 3; x < 106; x += 3) g.p(x, 37, s);
  const pane = (x, w) => g.r(x - 1, 13, w + 2, 18, D).r(x, 14, w, 16, '#6db4d4').r(x, 14, w, 3, '#9fdcec').l(x + 2, 28, x + w - 5, 15, '#b9ebf4');
  const door = x => g.r(x - 1, 12, 16, 29, '#8d94b2').r(x, 13, 14, 28, '#c5cade').r(x + 7, 13, 1, 28, '#6a7194').r(x + 2, 16, 4, 11, '#6db4d4').r(x + 9, 16, 4, 11, '#6db4d4').r(x + 2, 16, 4, 2, '#b9ebf4').r(x + 9, 16, 4, 2, '#b9ebf4').r(x, 32, 7, 4, Y).r(x + 8, 32, 6, 4, Y);
  if (nose) { pane(5, 16); door(25); pane(44, 20); g.r(68, 13, 21, 13, '#1d1a33'); txt(g, '급행', 69, 14, '#ff6a52'); rider(g, 8, 14, '#e0a07c', '#5a4058'); g.poly([[92, 12], [96, 12], [104, 30], [92, 30]], D).poly([[93, 14], [95, 14], [102, 29], [93, 29]], '#8fd0e4').l(95, 27, 96, 19, '#d7f5fa').r(102, 34, 5, 3, '#fff8d0').r(98, 38, 9, 3, '#ff6a52'); }
  else { pane(6, 18); door(28); pane(48, 18); door(70); pane(90, 14); rider(g, 10, 14, '#c98a6c', '#3d3a5c'); rider(g, 52, 14, '#e0a07c', '#5a4058'); }
  g.r(4, 42, nose ? 98 : 104, 4, '#4a4e70').r(10, 46, 26, 3, '#363a58').r(72, 46, 26, 3, '#363a58'); return g.o(INK);
};
const puff = n => spr('puff' + n, () => new G(14, 12).e(7, 6, 2 + n, 1.6 + n * 0.8, '#fff6e6').e(7.6, 6.8, 1 + n * 0.8, 0.8 + n * 0.6, '#d9d0e0'));

function ride(f, e, r) {
  const x = R(r.x / 2), y = R(r.y / 2), t = e.t, c = f.c;
  for (let i = 0; i < 12; i++) { const L = 16 + (i * 13) % 26, m = f.w + L, v = 260 + (i % 4) * 90, X = m - ((i * 71 + t * v) % m) - L, Y = 34 + (i * 37) % 104; c.fillStyle = i % 3 ? '#fff6e0' : '#ffe08a'; c.fillRect(F(X), Y, L, 1); } // 속도선
  if (r.kind === 'bus') {
    const b = F(t * 9) & 1, bx = x - 56, by = y - 57 + b;
    put(f, spr('rd:sh', () => new G(116, 6).e(58, 3, 56, 3, '#14102a', 0.62)), x - 58, y - 3);
    for (let i = 0; i < 5; i++) { const k = (t * 2.4 + i / 5) % 1; put(f, puff(Math.min(3, F(k * 4))), bx - 4 - k * 34, y - 9 - k * 9 - (i & 1) * 3); }
    put(f, spr('rd:bus', busBody), bx, by); put(f, spr('rd:me', passenger), bx + 43, by + 18); put(f, spr('rd:sill', () => new G(22, 4).r(0, 0, 22, 2, '#ffcf3e').r(0, 2, 22, 1, '#e0962a')), bx + 41, by + 35);
    for (const w of [22, 88]) put(f, wheel(F(t * 30) & 3, 7), bx + w - 9, y - 17);
  } else {
    const rail = spr('rd:rail', () => { const g = new G(96, 16); g.r(0, 4, 96, 12, '#6b5a72').rd(0, 4, 96, 12, '#8a7484', 0.4).rd(0, 9, 96, 7, '#4d4058', 0.4); for (let i = 0; i < 96; i += 12) g.r(i, 4, 7, 4, '#8f6248').r(i, 7, 7, 1, '#5c3d3a'); return g.r(0, 1, 96, 2, '#e3e7f5').r(0, 3, 96, 1, '#4a4a6c'); }), o = F(e.scroll / 2) % 96;
    for (let a = -o; a < f.w; a += 96) put(f, rail, a, y - 3);
    const b = F(t * 7) % 3 === 0 ? 1 : 0, bx = x - 54, by = y - 52 + b;
    put(f, spr('rd:t2', () => trainCar(false)), bx - 112, by + 1 - b); put(f, spr('rd:joint', () => new G(6, 30).r(0, 0, 6, 30, '#34304c').r(1, 0, 1, 30, '#5c5880').r(4, 0, 1, 30, '#5c5880')), bx - 3, by + 11);
    put(f, spr('rd:t1', () => trainCar(true)), bx, by); put(f, spr('rd:me', passenger), bx + 45, by + 12); put(f, spr('rd:sill2', () => new G(22, 2).r(0, 0, 22, 1, '#263056').r(0, 1, 22, 1, '#dfe3f0')), bx + 43, by + 30);
    for (const w of [-96, -80, -34, -18, 13, 29, 76, 92]) if (bx + w > -12) put(f, wheel(F(t * 30) & 3, 4), bx + w - 5, y - 10);
    for (let i = 0; i < 8; i++) { const k = (t * 3 + i * 0.37) % 1; c.fillStyle = k < 0.5 ? '#fff6b0' : '#ff9a3c'; c.fillRect(F(bx + (i & 1 ? 10 : 74) - k * 22), F(y - 3 - Math.sin(k * 3) * (4 + i % 4 * 2)), k < 0.4 ? 2 : 1, 1); } // 불꽃
    for (let i = 0; i < 2; i++) { const g = F(t * 12 + i) & 1; c.fillStyle = '#fff3b0'; c.fillRect(bx + 107, by + 34 + i, g ? 10 : 6, 1); }
  }
}

/* ───────── 7. 상사와 공격 ───────── */
const bossArt = (kind, n) => {
  const g = new G(62, 62), P = { s: '#ff9d78', l: '#ffc6a0', d: '#d9694f', n: '#f2735a', h: '#3b2a3e', u: '#8a5f3e', U: '#63402f', w: '#fff6e6', t: '#58b04a', y: '#ffe27a' };
  const layer = fn => { const t = new G(62, 62); fn(t); t.o(INK); g.b(t, 0, 0); };
  layer(t => { for (const [x, y, rx, ry] of [[12, 52, 9, 6], [24, 54, 11, 7], [38, 54, 11, 7], [50, 52, 9, 6], [31, 50, 14, 6]]) t.e(x, y, rx, ry, '#4a3f78'); for (const [x, y, rx, ry] of [[12, 50, 7, 4], [24, 51, 9, 4], [38, 51, 9, 4], [50, 50, 7, 4]]) t.e(x, y, rx, ry, '#6e60a8'); for (const [x, y] of [[10, 48], [22, 49], [36, 49], [49, 48]]) t.e(x, y, 4, 1.6, '#978ad0'); });
  layer(t => t.poly([[9, 50], [11, 41], [20, 36], [42, 36], [51, 41], [53, 50]], P.u).poly([[9, 50], [11, 41], [16, 38], [16, 50]], P.U).poly([[24, 36], [38, 36], [32, 49], [29, 49]], P.w).poly([[22, 36], [26, 36], [30, 49], [26, 49]], P.U).poly([[37, 36], [41, 36], [36, 49], [32, 49]], P.U).poly([[28, 37], [33, 37], [32, 40], [34, 49], [28, 49], [29, 40]], P.t).p(30, 42, P.y).p(32, 44, P.y).p(30, 46, P.y).p(31, 39, P.y));
  layer(t => { // 머리: 벗어진 정수리와 넘겨 빗은 세 가닥
    t.e(31, 20, 14.5, 14.5, P.s).e(30, 28, 15.5, 9.5, P.s).e(46, 23, 3.4, 4.4, P.s).e(46.4, 23.4, 1.6, 2.4, P.d); for (let y = 0; y < 40; y++) for (let x = 14; x < 48; x++) if (t.at(x, y) === C(P.s)) { if (y > 33 + (x & 1) || (x > 41 && y > 16 && y < 34 && (x > 42 || (x + y) & 1))) t.p(x, y, P.d); else if (y < 11 && x > 20 && x < 31 && (y < 9 || (x + y) & 1)) t.p(x, y, P.l); }
    t.r(42, 12, 4, 8, P.h).r(41, 15, 2, 6, P.h).r(44, 10, 2, 3, P.h).r(17, 13, 2, 5, P.h); t.r(22, 8, 4, 1, '#fff3e2').r(21, 9, 2, 2, '#fff3e2');
  });
  for (const [a, b, q] of [[43, 11, 16], [43, 9, 19], [42, 7, 23]]) { let px = a, py = b; for (let x = a; x >= q; x--) { const u = (a - x) / (a - q), y = R(b - Math.sin(u * 2.5) * 5 + u * 2); g.l(px, py, x, y, P.h); px = x; py = y; } }
  // 눈썹, 안경, 코, 수염
  g.l(17, 14, 24, 18, P.h, 2).l(37, 14, 30, 18, P.h, 2);
  for (const x of [21, 33]) g.e(x, 22, 5.4, 4.8, INK).e(x, 22, 4.2, 3.6, '#e4f6ff').r(x - 3, 19, 2, 1, '#ffffff').r(x - 2, 22, 2, 2, INK); g.r(26, 21, 2, 1, INK).r(38, 21, 6, 1, INK).l(18, 24, 21, 20, '#a9dcf0').l(31, 24, 34, 20, '#a9dcf0');
  g.e(25.5, 26.5, 4, 3.4, '#b84a40').e(25.3, 26, 3.4, 2.8, P.n).r(23, 24, 2, 1, '#ffc6a0').r(19, 29, 13, 2, P.h).r(18, 30, 2, 1, P.h).r(31, 30, 2, 1, P.h);
  if (kind === 'call') { if (n) g.e(26, 34, 6, 3.6, '#5c1424').r(21, 32, 10, 1, P.w).r(23, 36, 6, 1, '#ff7a6a'); else g.e(26, 33, 4, 2, '#5c1424').r(23, 32, 6, 1, P.w); }
  else g.r(20, 33, 12, 1, '#5c1424').r(32, 32, 2, 1, '#5c1424').r(24, 34, 7, 1, '#5c1424').r(25, 33, 2, 1, P.y);
  g.s(['r.r', '.r.', 'r.r'].map(s => s), 38, 10, { r: '#e02f3a' }).s(['rr.rr', 'r...r', '.....', 'r...r', 'rr.rr'], 36, 8, { r: '#e02f3a' }); g.r(37, 9, 3, 3, 0 || P.s); // 핏대
  if (kind === 'call') layer(t => { t.r(47, 14, 5, 20, '#e8323c').r(44, 13, 5, 6, '#e8323c').r(44, 29, 5, 6, '#e8323c').r(47, 14, 1, 20, '#ff8a7a').r(51, 15, 1, 18, '#a81c34').r(46, 21, 8, 3, P.s).r(46, 24, 8, 3, P.l).r(46, 27, 8, 2, P.s).r(47, 33, 9, 12, P.u).r(54, 34, 2, 11, P.U).r(47, 31, 8, 3, P.w); });
  else layer(t => { t.r(4, 29, 12, 18, '#2c2a44').r(5, 31, 10, 13, '#ffe03a').r(6, 33, 7, 2, '#4a3410').r(6, 37, 5, 2, '#4a3410').r(6, 41, 6, 1, '#4a3410').r(5, 31, 10, 1, '#fff6a8').r(9, 45, 2, 1, '#8d93b4').r(12, 40, 6, 3, P.s).r(12, 43, 6, 3, P.l).r(12, 46, 6, 2, P.s).r(2, 41, 3, 4, P.s).r(16, 40, 7, 9, P.u).r(16, 40, 2, 9, P.w); });
  return g;
};
function boss(f, e, b) {
  const x = R(b.x / 2), y = R(b.y / 2 + Math.sin(e.t * 3) * 2), n = F(e.t * 7) & 1, c = f.c, shake = b.kind === 'call' && n ? 1 : 0;
  put(f, spr('bs:' + b.kind + (b.kind === 'call' ? n : 0), () => bossArt(b.kind, n)), x - 31 + shake, y - 33);
  if (b.kind === 'call') { const k = F(e.t * 10) % 4; for (let i = 0; i <= k && i < 3; i++) put(f, spr('bs:w' + i, () => { const r = 6 + i * 5, g = new G(8, r * 2 + 3); for (let a = -0.8; a <= 0.8; a += 0.04) g.p(6 - (Math.cos(a) - 0.66) * r * 0.9, r + 1 + Math.sin(a) * r, '#ffe27a').p(5 - (Math.cos(a) - 0.66) * r * 0.9, r + 1 + Math.sin(a) * r, '#ff8a3c'); return g; }), x - 25 - i * 5, y - 7 - i * 5); }
  else { const k = F(e.t * 4) % 4; put(f, spr('bs:dot' + k, () => { const g = new G(22, 15); g.r(2, 1, 18, 9, '#ffe03a').r(1, 2, 20, 7, '#ffe03a').r(14, 10, 4, 1, '#ffe03a').r(16, 11, 2, 1, '#ffe03a'); for (let i = 0; i < 3; i++) g.r(5 + i * 5, i === k ? 4 : 5, 2, 2, '#4a3410'); return g.o(INK); }), x - 40, y - 30); }
  put(f, spr('bs:name', () => { const g = new G(34, 15); g.r(1, 1, 32, 13, '#e02f3a').r(1, 1, 32, 1, '#ff8a7a').r(1, 13, 32, 1, '#a81c34'); txt(g, '부장님', 3, 2, '#ffffff'); return g.o(INK); }), x - 17, y + 17); void c;
}
const burst = (n, w, h, a, b) => { const g = new G(w + 4, h + 4), cx = w / 2 + 2, cy = h / 2 + 2, pts = k => { const o = []; for (let i = 0; i < 24; i++) { const q = i / 24 * 6.283 + n * 0.13, r = i & 1 ? 0.7 : 1; o.push([cx + Math.cos(q) * w / 2 * r * k, cy + Math.sin(q) * h / 2 * r * k]); } return o; }; return g.poly(pts(1), a).poly(pts(0.76), b).o(INK); };
const TALK = [['지금', '어디?'], ['잠깐', '만!!'], ['이것', '만 좀']];
function shot(f, e, s) {
  const x = R(s.x / 2), y = R(s.y / 2), k = F(s.age * 14), n = k & 1;
  if (s.kind === 'call') {
    put(f, spr('st:b' + n, () => burst(n, 32, 28, '#ff3b3b', '#ffcf3e')), x - 18, y - 16);
    put(f, spr('st:call', () => boxed(['..rrrrrrrrrrr..', '.rlRRRRRRRRRRr.', 'rRRRrrrrrrrRRRr', 'rRRr.wwwww.rRRr', 'rrr..wwwww..rrr', '...rRRRRRRRr...', '..rRRwkwkwRRr..', '.rRRRkwkwkRRRr.', '.rRRRwkwkwRRRr.', 'rlRRRRRRRRRRRRr', 'rrrrrrrrrrrrrrr'], { r: '#a81c34', R: '#e8323c', l: '#ff9a8a', w: '#fff6e6', k: '#34304c' })), x - 8 + (n ? 1 : -1), y - 7 - ((k >> 1) & 1));
  } else {
    const i = s.n % 3; f.c.fillStyle = '#ffe27a'; for (let a = 0; a < 3; a++) f.c.fillRect(x + 15 + ((k + a) % 3), y - 7 + a * 6, 7 - a % 2 * 3, 1);
    put(f, spr('st:t' + i, () => { const g = new G(34, 32), [a, b] = TALK[i]; g.r(4, 5, 23, 19, '#ffe03a').r(3, 6, 25, 17, '#ffe03a').r(4, 5, 23, 1, '#fff6a8').r(3, 6, 1, 16, '#fff6a8').r(4, 23, 23, 1, '#e0a01e').r(27, 7, 1, 16, '#e0a01e').r(19, 24, 7, 1, '#ffe03a').r(21, 25, 5, 1, '#ffe03a').r(23, 26, 3, 1, '#e0a01e'); txt7(g, a, 4 + F((24 - sw7(a)) / 2), 7, '#3a2410'); txt7(g, b, 4 + F((24 - sw7(b)) / 2), 15, '#3a2410'); g.o(INK); const d = new G(34, 32); d.e(27, 6, 4.4, 4.4, '#ff3b3b').r(27, 4, 1, 5, '#ffffff').r(26, 5, 1, 1, '#ffffff').o(INK); return g.b(d, 0, 0); }), x - 16, y - 15 + (n ? 0 : 1));
  }
}

/* ───────── 8. HUD ───────── */
const heart = on => spr('h' + on, () => boxed(['.RR.RR.', 'RTTRRRR', 'RTRRRRr', '.RRRRr.', '..RRr..', '...r...'], on ? { R: '#ff4a5a', T: '#ffd0d0', r: '#c0243e' } : { R: '#4a4668', T: '#6a6690', r: '#3a3656' }));
const digit = (ch, c1, c2) => spr('dg' + ch + c1, () => { const q = ASC[ch], g = new G(q[0].length + 2, 9); q.forEach((r, j) => [...r].forEach((v, i) => v === '#' && g.p(i + 1, j + 1, j < 4 ? c1 : c2))); return g.o(INK, true); });
const digits = (f, s, x, y, c1, c2) => { for (const ch of s) { const cv = digit(ch, c1, c2); put(f, cv, x, y); x += cv.width - 1; } return x; };
const dw = s => [...s].reduce((a, ch) => a + ASC[ch][0].length + 1, 1);
function hud(f, e, h) {
  const wide = f.w >= 210, c = f.c;
  for (let i = 0; i < h.maxHp; i++) put(f, heart(i < h.hp), 4 + i * 10, 4 + (h.hp === 1 && i === 0 && F(e.t * 5) & 1 ? -1 : 0));
  put(f, spr('hc', () => new G(9, 9).e(4.5, 4.5, 3.5, 3.5, '#ffc42e').r(3, 2, 1, 3, '#fff3b0').r(4, 3, 1, 3, '#c26a10').o('#5a2410')), 37, 3); digits(f, 'x' + h.coins, 46, 3, '#fff3b0', '#ffc42e');
  const s = String(h.score).padStart(6, '0'); digits(f, s, f.w - 4 - dw(s), 3, '#ffffff', '#c9d4ff');
  const night = h.progress == null, y = wide ? 6 : 18;
  if (!night) {
    const x0 = wide ? F(f.w / 2) - 52 : 15, w = wide ? 104 : f.w - 31, k = F((w - 2) * h.progress);
    c.fillStyle = INK; c.fillRect(x0, y, w, 6); c.fillRect(x0 - 1, y + 1, w + 2, 4); c.fillStyle = '#4a4668'; c.fillRect(x0 + 1, y + 1, w - 2, 4); c.fillStyle = '#ff9a3c'; c.fillRect(x0 + 1, y + 1, k, 4); c.fillStyle = '#ffd75a'; c.fillRect(x0 + 1, y + 1, k, 2); c.fillStyle = '#6a6690'; for (let i = 1; i < 4; i++) if (w * i / 4 > k) c.fillRect(x0 + F(w * i / 4), y + 2, 1, 2);
    put(f, spr('hd:off', () => boxed(['.wwwww.', '.wgwgw.', '.wwwww.', '.wgwgw.', '.wwwww.', '.wgwgw.', 'wwwkwww'], { w: '#c9d4ff', g: '#5a78b8', k: '#34304c' })), x0 - 11, y - 3); put(f, spr('hd:home', () => boxed(['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrwwwwwrr', '..wywdw..', '..wywdw..', '..wwwdw..'], { r: '#ff6a52', w: '#fff3da', y: '#ffc42e', d: '#8f5a3c' })), x0 + w, y - 4);
    put(f, spr('hd:me', () => boxed(['..hhhh..', '.hHhhhh.', 'hHhhhhhh', 'hhhhshsh', 'hhsskssk', '.hsskssk', '..sssss.'], ME)), x0 + 1 + k - 5, y - 2 - (F(e.t * 8) & 1));
    if (wide) { const cv = label(h.label, '#ffffff', INK); put(f, cv, F(f.w / 2) - (cv.width >> 1), y + 9); }
  } else { const cv = label(h.label, '#ffe9a8', INK), x = wide ? F(f.w / 2) - ((cv.width + 12) >> 1) : 4; put(f, spr('hd:moon', () => boxed(['..yyy..', '.yyy...', 'yyy....', 'yyy....', 'yyyy..y', '.yyyyy.', '..yyy..'], { y: '#ffe27a' })), x, y - 2); put(f, cv, x + 11, y - 3); }
}

/* ───────── 9. 엔딩 ───────── */
const L_ = (g, w, h, fn) => { const t = new G(w, h); fn(t); t.o(INK); g.b(t, 0, 0); return g; };
// 엔딩용 큰 얼굴: 게임 속 머리와 같은 머리 모양, 눈꺼풀, 눈밑 그늘을 두 배 해상도로 다시 찍었다
const bigHead = expr => {
  const g = new G(42, 42), { h, H, i, s, S, r, b } = ME;
  L_(g, 42, 42, t => {
    t.e(19, 17, 15.5, 13.5, h).e(13, 22, 10.5, 11, h).e(23, 24, 12.5, 10, s).e(23, 27, 11, 8.6, s).e(9.5, 25.5, 3.4, 4, s).e(10, 25.5, 1.6, 2.4, S);
    t.poly([[15, 6], [12, 1], [20, 4], [21, 0], [26, 5]], h); // 뻗친 머리
    for (let y = 0; y < 42; y++) for (let x = 0; x < 42; x++) if (t.at(x, y) === C(s) && (y > 33 || (x < 15 && y > 25 && (x < 14 || (x + y) & 1)) || (x > 33 && y > 27 && (x + y) & 1))) t.p(x, y, S);
    t.poly([[5, 14], [32, 10], [36, 18], [35, 23], [32, 18], [30, 22], [27, 17], [23, 23], [20, 17], [16, 24], [13, 19], [12, 27], [8, 23]], h);
    t.e(16, 10, 9, 4, H).e(17.5, 12, 9.4, 4, h).r(24, 8, 4, 1, H).r(8, 15, 2, 4, H).r(11, 22, 2, 6, i).r(6, 20, 2, 5, i);
  });
  const eye = (x, w) => {
    if (expr === 'sleep') { g.r(x, 27, w, 1, INK).r(x - 1, 26, 1, 1, INK).r(x + w, 26, 1, 1, INK).r(x, 29, w, 1, b).rd(x, 30, w, 2, b, 0.5); }
    else if (expr === 'happy') { for (let k = 0; k < w; k++) g.r(x + k, 25 - R(Math.sin((k + 0.5) / w * Math.PI) * 2.6), 1, 2, INK); g.r(x, 28, w, 1, b); }
    else { g.r(x, 26, w, 2, INK).r(x - 1, 25, 2, 1, INK).r(x, 29, w, 1, b).rd(x, 30, w, 2, b, 0.5); }
  };
  eye(18, 6); eye(29, 5);
  if (expr === 'sleep') g.r(14, 30, 4, 2, r).r(33, 30, 2, 2, r).r(24, 33, 6, 1, '#8d2f3d').r(23, 32, 1, 1, '#8d2f3d').r(30, 32, 1, 1, '#8d2f3d');
  else if (expr === 'happy') { g.r(14, 29, 4, 2, r).r(33, 29, 2, 2, r).r(21, 30, 10, 1, INK).r(22, 31, 8, 1, '#ffffff').r(22, 32, 8, 1, '#8d2f3d').r(23, 33, 6, 1, '#ff7a6a').r(24, 34, 4, 1, INK).r(21, 31, 1, 2, INK).r(30, 31, 1, 2, INK).r(22, 33, 1, 1, INK).r(29, 33, 1, 1, INK); }
  else g.r(23, 32, 7, 1, '#7a3038').r(26, 33, 4, 3, '#ff8a86').r(28, 33, 1, 2, '#d9606a').r(14, 30, 3, 1, r);
  return g;
};
const CASE = () => boxed(['.......ccccc.......', '......c.....c......', '.....cc.....cc.....', 'lBBBBBBBBBBBBBBBBBl', 'BBBBBBBBBBBBBBBBBBB', 'BBBBBBBBBBBBBBBBBBB', 'dBBBBBBBBBBBBBBBBBd', 'cddBBBBBBBBBBBBBddc', 'cccdddBByyyBBdddccc', 'dddccccyyyyyccccddd', 'BBBdddcyykyycdddBBB', 'BBBBBBByyyyyBBBBBBB', 'BBBBBBBBBBBBBBBBBBB', 'dBBBBBBBBBBBBBBBBBd', 'ddddddddddddddddddd', '.ccccccccccccccccc.'], { B: '#f0a040', l: '#ffcf7a', d: '#d98432', c: '#a85a28', y: '#ffe27a', k: '#6f3a2c' });
const stripes = (g, x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (g.at(x, y) === C('#ef3f46') && (x + y) % 6 < 2) g.p(x, y, '#ffe27a'); };

const soul = n => { const g = new G(26, 34), w = '#eef2ff', b = '#b9c4f4'; g.e(13, 12, 9, 9.5, w).poly([[4, 12], [22, 12], [21, 22], [17, 27], [12, 29], [9 + n * 2, 33], [8, 28], [4, 22]], w).poly([[4, 15], [8, 18], [9, 26], [12, 29], [8, 28], [4, 22]], b).e(13, 5.5, 8.5, 4.5, b).r(9, 1, 2, 3, b).r(14, 0, 3, 3, b).r(9, 12, 3, 1, '#5a64a8').r(15, 12, 3, 1, '#5a64a8').r(11, 16, 5, 1, '#5a64a8').r(13, 19, 2, 2, '#ff8a96').r(12, 21, 4, 4, '#ff8a96').r(13, 25, 2, 1, '#ff8a96').e(3, 17 - n, 2, 2, w).e(23, 16 + n, 2, 2, w); return g.o('#6a74bc'); };

G.prototype.bandsIn = function (x, y, w, h, cols) { const n = cols.length - 1; for (let b = 0; b < h; b++) { const v = b / h * n, i = Math.min(n - 1, F(v)); for (let a = 0; a < w; a++) this.p(x + a, y + b, v - i > th(x + a, y + b) ? cols[i + 1] : cols[i]); } return this; };

/* ───────── 등록 ───────── */
const PIT = { sciencepark: ['#8a5a3c', '#5c3a34', '#2c1c30', '#140e20'], hanriver: ['#8a3a4a', '#5a2448', '#2c1238', '#140a22'], highway: ['#4c4a78', '#322e5a', '#1c1838', '#0c0a1e'], home: ['#4a4274', '#2e2854', '#1a1636', '#0a081a'], night: ['#34406c', '#202a50', '#101634', '#060818'] };
const LIP = { sciencepark: '#fff0c8', hanriver: '#ffb07a', highway: '#a8a4d8', home: '#9c94d0', night: '#8c9cd8' };
const TOP = 142;
function gap(f, e, o) {
  const w = R(o.w / 2), h = 180 - TOP, p = PIT[e.act];
  put(f, spr('gap-' + e.act + w, () => {
    const g = new G(w + 8, h).bands(0, h, [p[2], p[3], p[3], '#05040c']), wall = 7;
    // 양쪽 벽: 벽돌 단면
    for (const side of [0, 1]) for (let y = 3; y < h; y++) { const t = wall + ((y >> 2) % 2 ? 1 : 0) - (y > 26 ? 2 : 0); for (let i = 0; i < t; i++) { const x = side ? w + 7 - i : i, seam = y % 4 === 3 || ((i + ((y >> 2) % 2) * 3) % 6 === 5); g.p(x, y, seam ? p[2] : i === t - 1 ? p[side ? 0 : 1] : y < 14 ? p[0] : p[1]); } }
    // 바닥 윗면의 끝과 경고 줄무늬
    for (const side of [0, 1]) for (let i = 0; i < 10; i++) for (let y = 0; y < 5; y++) { const x = side ? w + 7 - i : i; g.p(x, y, y === 0 ? LIP[e.act] : y === 4 || i === 9 ? '#1c1226' : ((x + y) >> 1) % 4 < 2 ? '#ffd24a' : '#2a1c30'); }
    for (let x = 10; x < w - 2; x++) g.p(x, 0, p[1]).p(x, 1, p[2]);
    return g;
  }), R(o.x / 2) - 4, TOP);
}
function airPuff(f, e, o) { const r = 5 + o.age * 11, n = o.age > 0.6 ? 1 : 2; f.c.fillStyle = '#fffdf0'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; f.c.fillRect(R(o.x / 2 + Math.cos(a) * r), R(o.y / 2 + Math.sin(a) * r * 0.4), n + (i & 1), n); } }


/* ───────── 내보내기 ───────── */
// 게임 쪽에서는 이 객체만 쓴다. 호출 순서와 인자는 프로토타입의 registerArt('a', …)와 같다.
export const art = {
  drawGap(c, e, o) { on(c, e, f => gap(f, e, o)); },
  drawPuff(c, e, o) { on(c, e, f => airPuff(f, e, o)); },
  drawBackground(c, e, act) { open(e); background(fr, e, act); },
  drawForeground(c, e, act) { on(c, e, f => foreground(f, e, act)); },
  drawPlayer(c, e, p) { on(c, e, f => { shadow(f, p.x, e.groundY, p.pose === 'down' ? 24 : 12 - Math.min(5, (e.groundY - p.y) / 16)); player(f, p.x, p.y, p.pose, p.phase, e.t, p.boost); }); },
  drawObstacle(c, e, o) { on(c, e, f => obstacle(f, o, e.t)); },
  drawItem(c, e, i) { on(c, e, f => item(f, i, e.t)); },
  drawRide(c, e, r) { on(c, e, f => ride(f, e, r)); },
  drawBoss(c, e, b) { on(c, e, f => boss(f, e, b)); },
  drawShot(c, e, s) { on(c, e, f => shot(f, e, s)); },
  drawHud(c, e, h) { const f = fr && fr.e === e ? fr : open(e); if (!h.hidden) hud(f, e, h); flush(c, e, f); },
};

// 엔딩 그림(endings.ts)이 같은 도구로 그리도록 내보낸다.
export { G, C, F, R, th, clamp, rnd, spr, put, tile, open, flush, boxed, head, bigHead, txt, tw, label, stars, speck, hedge, bossArt, soul, L_, OBS, shot, ME, FAR, INK, CASE, stripes, win, villa, cloud, boss };
