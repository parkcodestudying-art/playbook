/* eslint-disable */
// @ts-nocheck
/*
 * 도트 그림 위에 세 톤 음영(cel), 빛(light), 색 섞기(mix)를 입히는 도구.
 * docs/specs/boss-battle-and-endings/prototype.html의 `new/kit.js` 구간을 그대로 옮겼습니다.
 * 그림이 바뀌지 않게 하려고 형식 검사와 린트는 끄고, 게임 규칙 쪽에서 얇은 껍데기로 감쌉니다.
 */
import { C, F, G, INK, R } from "./pixel-art";

export const rgb = (v) => [v & 255, v >> 8 & 255, v >> 16 & 255];
export const pack = (r, g, b) => (255 << 24 | R(b) << 16 | R(g) << 8 | R(r)) >>> 0;
export const mix = (v, w, k) => {
  const a = rgb(v), b = rgb(w);
  return pack(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
};
export function cel(g, tone, draw, o = {}) {
  const { d = 2, l = 1, ink = INK, dx = 1, dy = 1, over } = o;
  const t = new G(g.w, g.h);
  draw(t, tone[0]);
  const src = t.d.slice(), base = C(tone[0]);
  const empty = (x, y) => x < 0 || y < 0 || x >= g.w || y >= g.h || !src[y * g.w + x];
  for (let y = 0;y < g.h; y++)
    for (let x = 0;x < g.w; x++) {
      if (src[y * g.w + x] !== base)
        continue;
      let s = 0;
      for (let k = 1;k <= d; k++)
        if (empty(x + dx * k, y + dy * k) || empty(x, y + dy * k))
          s = 1;
      let h = 0;
      if (tone[2]) {
        for (let k = 1;k <= l; k++)
          if (empty(x - dx * k, y - dy * k) && empty(x, y - dy * k))
            h = 1;
      }
      if (s && tone[1])
        t.d[y * g.w + x] = C(tone[1]);
      else if (h)
        t.d[y * g.w + x] = C(tone[2]);
    }
  if (over)
    over(t);
  if (ink)
    t.o(ink);
  g.b(t, 0, 0);
  return g;
}
export function light(g, cx, cy, rx, ry, c, ks = [0.1, 0.2, 0.32], clip) {
  const L = C(c), n = ks.length;
  for (let y = Math.max(0, F(cy - ry));y <= Math.min(g.h - 1, cy + ry); y++)
    for (let x = Math.max(0, F(cx - rx));x <= Math.min(g.w - 1, cx + rx); x++) {
      const q = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (q >= 1 || clip && !clip(x, y))
        continue;
      const v = g.d[y * g.w + x];
      if (!v)
        continue;
      g.d[y * g.w + x] = mix(v, L, ks[Math.min(n - 1, F((1 - q) * n))]);
    }
  return g;
}
export function wash(g, pts, c, k) {
  const m = new G(g.w, g.h).poly(pts, "#ffffff"), L = C(c);
  for (let i = 0;i < g.d.length; i++)
    if (m.d[i] && g.d[i])
      g.d[i] = mix(g.d[i], L, k);
  return g;
}
export function grad(g, x, y, w, h, cols) {
  const n = cols.length;
  for (let j = 0;j < h; j++)
    g.r(x, y + j, w, 1, cols[Math.min(n - 1, F(j / h * n))]);
  return g;
}
export const sub = (w, h, fn) => {
  const g = new G(w, h);
  fn(g);
  return g;
};

