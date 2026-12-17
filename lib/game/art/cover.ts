/* eslint-disable */
// @ts-nocheck
/*
 * 표지와 이야기 세 컷의 도트 그림, "사팤 대탈출!" 로고.
 * docs/specs/cover-and-story/prototype.html의 `src/cover.ts` 구간을 그대로 옮겼습니다.
 * 그림이 바뀌지 않게 하려고 형식 검사와 린트는 끄고, 게임 규칙 쪽(cover-renderer)에서 얇은 껍데기로 감쌉니다.
 */
import { C, F, G, INK, R, art, put, rnd, spr, stars, tw, txt } from "./pixel-art";
import { cel, mix, sub, wash } from "./kit";
import { HAIR, PANTS, SHIRT, SKIN, TIE, heroHead } from "./heads";
import { alertShot, bossSprite, revision } from "./bosses";

var GL = {
  사: [35, [[9, 0, 7, 9], { d: [9, 8, 0, 31, 7] }, { d: [9, 8, 17, 31, 7] }, [24, 0, 6, 33], [29, 13, 6, 6]]],
  팤: [37, [[0, 0, 21, 4], [0, 12, 21, 4], [4, 4, 5, 8], [13, 4, 5, 8], [25, 0, 6, 17], [30, 5, 6, 5], [3, 19, 28, 4], [25, 19, 6, 14], [3, 25, 24, 4]]],
  대: [37, [[0, 3, 17, 5], [0, 3, 6, 26], [0, 24, 18, 5], [20, 1, 5, 31], [25, 13, 5, 5], [30, 0, 6, 33]]],
  탈: [37, [[0, 0, 20, 4], [0, 6, 19, 3], [0, 11, 20, 4], [0, 0, 6, 15], [24, 0, 6, 15], [29, 5, 6, 5], [3, 17, 27, 4], [24, 17, 6, 9], [3, 23, 27, 4], [3, 23, 6, 10], [3, 29, 28, 4]]],
  출: [34, [[12, 0, 8, 3], [3, 4, 26, 4], { d: [13, 7, 4, 14, 7] }, { d: [13, 7, 21, 14, 7] }, [0, 15, 32, 4], [13, 19, 6, 3], [4, 21, 25, 3], [23, 21, 6, 6], [4, 25, 25, 3], [4, 25, 6, 7], [4, 30, 26, 3]]],
  "!": [12, [[1, 0, 9, 10], [2, 10, 7, 11], [2, 26, 8, 7]]]
};
var lw = (str) => [...str].reduce((a, c) => a + GL[c][0], 0);
function logo(str, s) {
  const W = lw(str) * s + 14, H = 33 * s + 10;
  return sub(R(W), R(H), (g) => {
    const m = new G(g.w, g.h), sk = 0.16;
    let ox = 0;
    for (const ch of str) {
      const [cw, st] = GL[ch];
      for (const q of st) {
        const [x, y, w, h] = q.d ? [0, q.d[1], q.d[4], q.d[3] - q.d[1]] : q;
        for (let b = R(y * s);b < R((y + h) * s); b++) {
          const qx = q.d ? q.d[0] + (q.d[2] - q.d[0]) * (b / s - q.d[1]) / (q.d[3] - q.d[1]) : x;
          m.r(R((ox + qx) * s + (33 * s - b) * sk) + 4, b + 3, Math.max(1, R(w * s)), 1, "#ffffff");
        }
      }
      ox += cw;
    }
    const H0 = 33 * s, face = new G(g.w, g.h);
    for (let y = 0;y < g.h; y++)
      for (let x = 0;x < g.w; x++)
        if (m.at(x, y)) {
          const v = (y - 3) / H0;
          let c = v < 0.3 ? "#fff3b0" : v < 0.55 ? "#ffd24a" : v < 0.8 ? "#ff9a3c" : "#f2683c";
          if (!m.at(x - 1, y - 1) && !m.at(x, y - 1))
            c = "#ffffff";
          face.p(x, y, c);
        }
    face.o(INK, true);
    face.o(INK, true);
    const sh = new G(g.w, g.h);
    sh.b(face, 1, 3);
    sh.map1("#7c2346");
    g.b(sh, 0, 0);
    g.b(face, 0, 0);
    g.o("#12102a", true);
  });
}
var dashHead = () => {
  const g = heroHead("none", 2);
  const cx = 24, ey = 30, L = 17, Rr = 30, M = 24, my = 40;
  g.l(L - 4, ey - 6, L + 3, ey - 3, HAIR[1], 2).l(Rr - 2, ey - 3, Rr + 5, ey - 6, HAIR[1], 2);
  for (const x of [L, Rr])
    g.r(x - 3, ey - 1, 7, 6, INK).r(x - 2, ey, 5, 4, "#ffffff").r(x, ey, 3, 4, INK).r(x + 1, ey + 1, 1, 1, "#ffffff").r(x - 2, ey + 6, 5, 1, "#c98a8e");
  g.r(M - 5, my - 2, 11, 6, INK).r(M - 4, my - 1, 9, 4, "#ffffff").r(M - 4, my + 1, 9, 1, "#c9cde6").r(M - 1, my - 1, 1, 4, "#c9cde6").r(M + 2, my - 1, 1, 4, "#c9cde6");
  g.r(L - 5, ey + 7, 4, 2, "#f7a58c").r(Rr + 4, ey + 7, 3, 2, "#f7a58c");
  return g;
};
var HW = 124;
var HH = 122;
var hero = (n) => sub(HW, HH, (g) => {
  const SH = ["#8a4a34", "#5a2c28", "#c07a54"];
  cel(g, ["#34509a", "#22346c", "#4c6cb8"], (t, c) => t.l(54, 82, 44, 95, c, 15).l(44, 95, 24, 96, c, 12), { d: 2 });
  cel(g, SH, (t, c) => t.poly([[25, 88], [25, 103], [16, 107], [10, 102], [12, 90], [18, 87]], c), { d: 2, l: 1, over: (t) => t.r(10, 90, 3, 13, "#33202c") });
  cel(g, SHIRT, (t, c) => t.l(46, 56, 30, 66, c, 12).l(30, 66, 21, 62, c, 10), { d: 2 });
  cel(g, ["#e8952e", "#a85a1c", "#ffc86a"], (t, c) => t.poly(n ? [[2, 58], [25, 66], [18, 87], [-4, 79]] : [[1, 62], [25, 67], [20, 89], [-4, 84]], c), { d: 2, l: 2, over: (t) => {
    t.l(0, 72, 21, 78, "#7a3c14", 2).r(9, 73, 5, 5, "#ffe27a");
  } });
  cel(g, ["#7a3c14", "#54260c"], (t, c) => t.l(9, 60, 12, 55, c, 2).l(12, 55, 21, 58, c, 2).l(21, 58, 20, 64, c, 2));
  cel(g, SKIN, (t, c) => t.e(17, 59, 5.5, 5, c), { d: 1, l: 1 });
  cel(g, PANTS, (t, c) => t.l(70, 82, 84, 88, c, 18).l(85, 89, 87, 104, c, 14), { d: 3, l: 2 });
  cel(g, SH, (t, c) => t.poly([[79, 104], [95, 103], [106, 110], [107, 117], [80, 118]], c), { d: 2, l: 2, over: (t) => t.r(80, 116, 28, 2, "#33202c") });
  cel(g, PANTS, (t, c) => t.poly([[47, 76], [79, 76], [79, 90], [66, 92], [48, 88]], c), { d: 2 });
  cel(g, SHIRT, (t, c) => t.poly([[52, 48], [74, 48], [84, 55], [80, 80], [47, 80], [42, 56]], c), { d: 3, l: 1 });
  g.r(47, 78, 33, 4, INK).r(48, 79, 31, 2, "#7a3c14").r(61, 78, 6, 4, "#ffcf3e");
  g.l(60, 62, 57, 77, "#c9cde6").l(72, 60, 76, 70, "#c9cde6");
  cel(g, SHIRT, (t, c) => t.l(79, 58, 94, 67, c, 13).l(94, 67, 103, 55, c, 11), { d: 2, l: 1 });
  cel(g, SKIN, (t, c) => t.e(106, 49, 7.5, 7.5, c), { d: 2, l: 1, over: (t) => t.r(101, 47, 1, 5, SKIN[1]).r(105, 46, 1, 5, SKIN[1]).r(109, 47, 1, 5, SKIN[1]).r(101, 52, 9, 1, SKIN[1]) });
  cel(g, SKIN, (t, c) => t.r(58, 42, 11, 10, c), { d: 2 });
  g.b(dashHead(), 42, 0);
  g.poly([[55, 47], [64, 55], [59, 60], [51, 51]], "#ffffff").poly([[72, 47], [64, 55], [69, 60], [76, 51]], "#ffffff").l(55, 48, 59, 60, "#9fa5cc").l(72, 48, 69, 60, "#9fa5cc");
  cel(g, TIE, (t, c) => t.poly([[61, 54], [68, 54], [67, 60], [62, 60]], c).poly(n ? [[62, 58], [67, 61], [50, 70], [36, 67], [24, 74], [20, 66], [36, 59], [50, 62]] : [[62, 58], [67, 61], [50, 68], [36, 71], [22, 66], [22, 58], [36, 63], [50, 60]], c), { d: 2, l: 1, over: (t) => {
    for (let y = 0;y < t.h; y++)
      for (let x = 0;x < 60; x++)
        if (t.at(x, y) === C(TIE[0]) && (x + y) % 8 < 2)
          t.p(x, y, "#ffe27a");
  } });
});
var SKY = ["#1c1a4a", "#2c2360", "#472c74", "#6e3580", "#9c3f80", "#c94f74", "#ee6c5c", "#ff9350", "#ffbc5c", "#ffdc84"];
function bg(w, h, cx, hz) {
  return spr(`cv:bg${w}x${h}:${cx}:${hz}`, () => sub(w, h, (g) => {
    for (let y = 0;y < hz; y++) {
      const v = Math.pow(y / hz, 1.05) * SKY.length;
      g.r(0, y, w, 1, SKY[Math.min(SKY.length - 1, F(v))]);
    }
    for (let i = 1;i < SKY.length; i++) {
      const y = R(Math.pow(i / SKY.length, 1 / 1.05) * hz);
      for (let x = 0;x < w; x++)
        if ((x + F(x / 7) * 3) % 11 < 5)
          g.p(x, y - 1, SKY[i]);
    }
    stars(g, 7, F(w * h / 1400), hz * 0.35, ["#ffffff", "#c9b8ff"]);
    const sy = hz - 34;
    for (let i = 0;i < 18; i++) {
      const a = Math.PI + i / 18 * Math.PI * 1 + 0.06, b = a + 0.085, L = w + h;
      wash(g, [[cx, sy], [cx + Math.cos(a) * L, sy + Math.sin(a) * L], [cx + Math.cos(b) * L, sy + Math.sin(b) * L]], "#ffd27a", 0.14);
    }
    g.e(cx, sy, 62, 62, "#ffb45c").e(cx, sy, 57, 57, "#ffd27a").e(cx, sy, 50, 50, "#ffeaa8");
    const q = rnd(11);
    for (let x = -4;x < w; ) {
      const bw = 10 + F(q() * 14), bh = 12 + F(q() * 26);
      g.r(x, hz - bh, bw, bh, ["#6a2f68", "#5a2a62", "#7c3a6c"][F(q() * 3)]);
      for (let y = hz - bh + 3;y < hz - 2; y += 5)
        for (let i = 2;i < bw - 2; i += 4)
          if (q() < 0.35)
            g.r(x + i, y, 2, 2, "#ffc070");
      x += bw + (q() < 0.3 ? 3 : 0);
    }
    const bx = cx - 66, bw = 132, by = hz - 58;
    g.r(bx - 1, by - 1, bw + 2, 60, INK).r(bx, by, bw, 58, "#7a4a70").r(bx, by, bw, 12, "#f3d9b4").r(bx, by, bw, 1, "#fff3d8").r(bx, by + 11, bw, 1, "#b98a7c");
    for (let y = by + 15;y < hz - 3; y += 8)
      for (let x = bx + 4;x < bx + bw - 6; x += 8) {
        const on = q() < 0.6;
        g.r(x, y, 6, 5, on ? "#ffd878" : "#4a3468").r(x, y, 6, 1, on ? "#fff3b0" : "#5c4480");
      }
    const road = ["#4a3560", "#43305a", "#3c2a54"];
    for (let y = hz;y < h; y++) {
      const v = (y - hz) / (h - hz);
      g.r(0, y, w, 1, ["#5c3a5c", "#543556", "#4a3050"][F(v * 3)] || "#4a3050");
      const hw = 16 + v * Math.max(w * 0.62, 150);
      g.r(R(cx - hw), y, R(hw * 2), 1, road[Math.min(2, F(v * 3))]).r(R(cx - hw), y, Math.max(1, R(v * 5)), 1, "#ffcf8a").r(R(cx + hw), y, Math.max(1, R(v * 5)), 1, "#ffcf8a");
    }
    g.r(0, hz, w, 1, "#ff9a5c");
  }));
}
var dashes = (f, w, h, cx, hz, t) => {
  for (let i = 0;i < 5; i++) {
    const u = (i / 5 + t * 0.55) % 1, v = u * u, v2 = Math.pow(Math.min(1, u + 0.09), 2);
    const y0 = hz + v * (h - hz), y1 = hz + v2 * (h - hz);
    f.c.fillStyle = "#ffe3b0";
    for (let y = R(y0);y < y1; y++) {
      const k = (y - hz) / (h - hz), q = Math.max(1, R(k * 9));
      f.c.fillRect(R(cx - q / 2), y, q, 1);
    }
  }
};
var tint = (key, mk, k, c = "#5a2060") => spr(key, () => {
  const g = mk();
  const v = C(c);
  for (let i = 0;i < g.d.length; i++)
    if (g.d[i])
      g.d[i] = mix(g.d[i], v, k);
  return g.o("#ffb06a", true);
});
var pad = (g, n = 2) => {
  const t = new G(g.w + n * 2, g.h + n * 2);
  t.b(g, n, n);
  return t;
};
var sign = () => sub(46, 44, (g) => {
  g.r(21, 20, 4, 24, INK).r(22, 20, 2, 24, "#8d98c4");
  g.r(1, 1, 44, 22, INK).r(2, 2, 42, 20, "#f2fff4").r(3, 3, 40, 18, "#1f8a5c").r(3, 3, 40, 1, "#3fb884");
  txt(g, "집", 8, 7, "#ffffff");
  g.l(22, 12, 34, 12, "#ffffff", 2).l(31, 8, 35, 12, "#ffffff", 2).l(31, 16, 35, 12, "#ffffff", 2);
});
function cover(f, t, o = {}) {
  const { w, h } = f, port = o.stack;
  const cx = port ? R(w / 2) : R(w * (w > 300 ? 0.72 : 0.72)), base = port ? h - R(o.foot ?? Math.max(70, h * 0.23)) : h - 6, hz = base - 50;
  f.c.drawImage(bg(w, h, cx, hz), 0, 0);
  dashes(f, w, h, cx, hz, t);
  const B = [["team", -57, -84, 0], ["issue", 56, -82, 1.7], ["chief", -25, -120, 0.8], ["client", 30, -122, 2.6]];
  const lift = port ? h < 350 ? 10 : 0 : 14;
  for (const [k, x, y, p] of [B[2], B[3], B[0], B[1]]) {
    const n = F(t * 4 + p) & 1, up = y < -100;
    put(f, tint(`cv:${k}${n}`, () => pad(bossSprite(k, "atk", n)), up ? 0.16 : 0.06), cx + x - 38, base + y + (up ? lift : 4) - 41 + Math.sin(t * 2.2 + p) * 2);
  }
  const fly = [["p", -74, -30, 0], ["a", 78, -34, 1]];
  for (const [k, x, y, p] of fly) {
    const n = F(t * 8 + p) & 1;
    put(f, spr("cv:" + k + n, () => k === "p" ? revision(n) : alertShot(n)), cx + x - 17, base + y - 17 + Math.sin(t * 3 + p * 2) * 3);
  }
  put(f, spr("cv:sign", sign), port ? Math.min(w - 50, cx + 64) : Math.min(w - 48, cx + 64), base - 34);
  const st = F(t * 7) & 1;
  put(f, spr("cv:sh" + st, () => new G(90, 10).e(45, 5, st ? 34 : 38, 4, "#241638")), cx - 40, base - 5);
  put(f, spr("cv:hero" + (F(t * 6) & 1), () => hero(F(t * 6) & 1)), cx - 64, base - 118 - st * 2);
  for (let i = 0;i < 3; i++) {
    const a = (t * 2 + i / 3) % 1;
    f.c.fillStyle = "#ffe3c0";
    const r = R(5 - a * 5);
    if (r > 0)
      f.c.fillRect(R(cx - 44 - a * 22), R(base - 4 - a * 10 - i * 2), r, r);
  }
  if (!o.noLogo) {
    if (port) {
      const a = spr("cv:l1p", () => logo("사팤", 1.3)), b = spr("cv:l2p", () => logo("대탈출!", 1.2)), y = Math.max(4, R((base - 158 - 92) / 2));
      put(f, a, R(w / 2 - a.width / 2) - 26, y);
      put(f, b, R(w / 2 - b.width / 2), y + 42);
    } else {
      const k = w >= 300 ? 1 : 0.8, a = spr("cv:l1" + k, () => logo("사팤", 1.45 * k)), b = spr("cv:l2" + k, () => logo("대탈출!", 1.03 * k)), y = w >= 300 ? 10 : 14;
      put(f, a, 8, y);
      put(f, b, 8, y + R(49 * k));
    }
  }
}
var bub = (s, c = "#ffffff", ink = "#2a2444") => sub(tw(s) + 16, 26, (g) => {
  const w = tw(s) + 12;
  g.r(2, 1, w - 2, 17, c).r(1, 2, w, 15, c).poly([[12, 17], [20, 17], [13, 23]], c);
  txt(g, s, 7, 4, ink);
  g.o(INK);
});
function cut1(f, t) {
  const { w, h } = f, cx = R(w / 2), b = R(Math.min(h - 22, h / 2 + 50)), late = t % 9 > 1.1;
  f.c.drawImage(spr(`c1:${w}x${h}`, () => sub(w, h, (g) => {
    g.r(0, 0, w, h, "#5a4a7a").r(0, 0, w, b - 104, "#463a68");
    for (let y = 0;y < 86; y++)
      g.r(0, b - 100 + y, w, 1, SKY[Math.min(9, 2 + F(y / 86 * 8))]);
    const q = rnd(4);
    for (let x = 0;x < w; ) {
      const bw = 10 + F(q() * 13), bh = 12 + F(q() * 30);
      g.r(x, b - 14 - bh, bw, bh, ["#6a2f68", "#5a2a62", "#7c3a6c"][F(q() * 3)]);
      for (let y = b - 11 - bh;y < b - 16; y += 5)
        for (let i = 2;i < bw - 2; i += 4)
          if (q() < 0.4)
            g.r(x + i, y, 2, 2, "#ffc070");
      x += bw;
    }
    g.e(cx + 58, b - 48, 17, 17, "#ffd27a").e(cx + 58, b - 48, 14, 14, "#fff0b8");
    for (let x = cx % 62 - 62;x < w; x += 62)
      g.r(x, b - 104, 4, 92, "#7a6a9c").r(x, b - 104, 1, 92, "#a596c4");
    g.r(0, b - 104, w, 4, "#7a6a9c").r(0, b - 104, w, 1, "#a596c4").r(0, b - 14, w, 5, "#7a6a9c").r(0, b - 14, w, 1, "#a596c4");
    wash(g, [[cx + 40, b - 100], [cx + 84, b - 100], [cx + 10, h], [cx - 90, h]], "#ffb45c", 0.16);
    g.r(0, b + 20, w, h - b - 20, "#8a5230").r(0, b + 20, w, 1, INK).r(0, b + 21, w, 6, "#d98c46").r(0, b + 21, w, 1, "#f6b672").r(0, b + 27, w, 2, "#5c3322");
    for (let x = cx % 50;x < w; x += 50)
      g.r(x, b + 29, 1, h, "#6f4028");
  })), 0, 0);
  put(f, spr("c1:ck" + late + (F(t * 2) & 1), () => sub(66, 30, (g) => {
    g.r(0, 0, 66, 30, INK).r(2, 2, 62, 26, "#3a1c34").r(4, 4, 58, 22, "#1c0f1c");
    const s = late ? "18:00" : "17:59";
    const d = new G(34, 12);
    let x = 0;
    for (const ch of s) {
      if (ch === ":") {
        if (F(t * 2) & 1)
          d.r(x + 1, 3, 1, 1, "#ffffff").r(x + 1, 6, 1, 1, "#ffffff");
        x += 4;
        continue;
      }
      const D = { 1: [".#.", "##.", ".#.", ".#.", "###"], 7: ["###", "..#", "..#", ".#.", ".#."], 5: ["###", "#..", "###", "..#", "###"], 9: ["###", "#.#", "###", "..#", "###"], 8: ["###", "#.#", "###", "#.#", "###"], 0: ["###", "#.#", "#.#", "#.#", "###"] }[ch];
      D.forEach((r, j) => [...r].forEach((q, i) => q === "#" && d.p(x + i, j, "#ffffff")));
      x += 4;
    }
    for (let y = 0;y < 12; y++)
      for (let i = 0;i < 34; i++)
        if (d.at(i, y))
          g.r(6 + i * 3 - 0, 7 + y * 3, 3, 3, late ? "#7dffb0" : "#ff5a5a");
  })), cx - 33, b - 98);
  put(f, spr("c1:body", () => sub(64, 44, (g) => {
    cel(g, SKIN, (t, c) => t.r(27, 0, 10, 12, c));
    cel(g, SHIRT, (t, c) => t.poly([[26, 7], [38, 7], [52, 12], [58, 22], [60, 44], [4, 44], [6, 22], [12, 12]], c), { d: 3 });
    g.poly([[25, 7], [32, 15], [28, 18], [22, 9]], "#ffffff").poly([[39, 7], [32, 15], [36, 18], [42, 9]], "#ffffff");
    cel(g, TIE, (t, c) => t.poly([[29, 14], [35, 14], [34, 19], [37, 36], [33, 42], [28, 36], [30, 19]], c));
  })), cx - 32, b - 22);
  put(f, spr("c1:h" + late, () => late ? dashHead() : heroHead("tired")), cx - 22, b - 66 - (late ? F(t * 8) & 1 : 0));
  put(f, spr("c1:lap", () => sub(62, 34, (g) => {
    cel(g, ["#8d98c4", "#5c6694", "#c9d4f4"], (t, c) => t.poly([[6, 2], [56, 2], [59, 30], [3, 30]], c), { d: 2 });
    g.e(31, 15, 3, 3, "#dfe6ff");
  })), cx - 31, b - 9);
  put(f, spr("c1:pp", () => sub(34, 60, (g) => {
    for (let i = 0;i < 11; i++) {
      const o = i * 7 % 5 - 2;
      g.r(1 + o + 1, 54 - i * 4, 30, 6, INK).r(2 + o + 1, 55 - i * 4, 28, 4, i % 4 === 2 ? "#ffe08a" : "#fffaf0").r(2 + o + 1, 58 - i * 4, 28, 1, "#c9cde6");
    }
  })), cx - 80, b - 38);
}
function cut2(f, t) {
  const { w, h } = f, cx = R(w / 2), cy = R(h / 2);
  f.c.drawImage(spr(`c2:${w}x${h}`, () => sub(w, h, (g) => {
    g.r(0, 0, w, h, "#3a1444");
    for (let i = 0;i < 20; i++) {
      const a = i / 20 * 6.283, b = a + 0.157, L = w + h;
      g.poly([[cx, cy], [cx + Math.cos(a) * L, cy + Math.sin(a) * L], [cx + Math.cos(b) * L, cy + Math.sin(b) * L]], "#541c54");
    }
    g.e(cx, cy + 8, 58, 50, "#6e2460").e(cx, cy + 8, 46, 39, "#8c3068");
  })), 0, 0);
  const tall = h > w * 0.9, dx = tall ? R(w / 2 - 40) : Math.min(150, R(w / 2 - 36)), d2 = tall ? dx : R(dx * 0.52), dy = tall ? 58 : -4;
  const P = [["team", -dx, -dy, "하나만 더!", 0], ["chief", dx, -dy, "한잔하지?", 0.6], ["client", -d2, tall ? dy + 8 : -dy + 12, "진짜 최종!", 1.2], ["issue", d2, tall ? dy + 8 : -dy + 12, "긴급!!", 1.8]];
  let drawn = 0;
  const heroNow = () => {
    put(f, spr("c2:hb", () => sub(64, 90, (g) => {
      cel(g, SHIRT, (t, c) => t.poly([[24, 4], [40, 4], [52, 9], [57, 20], [58, 90], [6, 90], [7, 20], [12, 9]], c), { d: 3 });
      cel(g, TIE, (t, c) => t.poly([[29, 8], [35, 8], [34, 13], [37, 38], [32, 45], [27, 38], [30, 13]], c));
    })), cx - 32, tall ? cy + 24 : h - 38);
    put(f, spr("c2:h", () => heroHead("panic")), cx - 22 + (F(t * 10) & 1), tall ? cy - 16 : h - 78);
  };
  for (const [k, x, y, s, p] of P) {
    if (drawn++ === 2)
      heroNow();
    const q = Math.min(1, Math.max(0, (t - p * 0.45) * 3)), e = 1 - (1 - q) * (1 - q), n = F(t * 4 + p) & 1;
    put(f, tint(`cv:${k}${n}`, () => pad(bossSprite(k, "atk", n)), 0.06), cx + x + (x < 0 ? -1 : 1) * (1 - e) * 90 - 38, cy + y - 41 + Math.sin(t * 3 + p) * 2);
  }
  for (const [k, x, y, s, p] of P) {
    if (t > p * 0.45 + 0.35) {
      const cv = spr("c2:b" + s, () => bub(s));
      let bx = cx + x - cv.width / 2 + 0;
      bx = Math.max(2, Math.min(w - cv.width - 1, bx));
      put(f, cv, bx, Math.max(2, cy + y - 58) + (F(t * 2 + p) & 1));
    }
  }
}
var run = (act, W, t, k) => {
  const cv = run.m[act] ??= document.createElement("canvas");
  if (cv.width !== W) {
    cv.width = W;
    cv.height = 180;
    run.c[act] = new Map;
  }
  const c = cv.getContext("2d");
  c.imageSmoothingEnabled = false;
  c.setTransform(0.5, 0, 0, 0.5, 0, 0);
  const m = run.c[act];
  const e = run.e[act + W] ??= { W: W * 2, H: 360, groundY: 292, act, actLabel: "", playerX: 80, cache: (key, w, h, d) => {
    const id = key + "|" + w + "|" + h;
    let q = m.get(id);
    if (!q) {
      q = document.createElement("canvas");
      q.width = w;
      q.height = h;
      d(q.getContext("2d"), w, h);
      m.set(id, q);
    }
    return q;
  } };
  e.t = t;
  e.scroll = t * 150 + k;
  art.drawBackground(c, e, act);
  art.drawForeground(c, e, act);
  const x = 80;
  art.drawPlayer(c, e, { x, y: 292, h: 66, pose: act === "home" ? "run" : "run", phase: (t * 2.4 + k * 0.01) % 1, boost: false });
  art.drawHud(c, e, { hidden: true });
  return cv;
};
run.m = {};
run.c = {};
run.e = {};
function cut3(f, t) {
  const { w, h } = f, A = ["sciencepark", "hanriver", "highway", "home"], c = f.c;
  c.fillStyle = INK;
  c.fillRect(0, 0, w, h);
  if (h > 166) {
    const W = w / 2, H = R(h / 2);
    A.forEach((a, i) => {
      const hh = Math.min(H - 2, 168), cv = run(a, W + 30, t, i * 130);
      const x = (i & 1) * W + (i & 1), y = (i >> 1) * H + (i >> 1);
      c.drawImage(cv, 14, 172 - hh, W - 1, hh, x, y + (H - 2 - hh), W - 1, hh);
    });
  } else {
    const n = 4, s = w / n;
    A.forEach((a, i) => {
      const cv = run(a, R(s) + 40, t, i * 130), x0 = R(i * s);
      c.save();
      c.beginPath();
      c.moveTo(x0 + (i ? 10 : 0), 0);
      c.lineTo(x0 + s + (i < 3 ? 8 : 0), 0);
      c.lineTo(x0 + s - (i < 3 ? 12 : 0), h);
      c.lineTo(x0 - (i ? 10 : 0), h);
      c.closePath();
      c.clip();
      c.drawImage(cv, x0 - 10, Math.min(0, h - 166));
      c.restore();
    });
    A.forEach((a, i) => {
      if (i) {
        for (let y = 0;y < h; y++) {
          c.fillStyle = "#fff6e0";
          c.fillRect(R(i * s + 9 - y / h * 20), y, 2, 1);
        }
      }
    });
  }
}

/** 장면 이름으로 그림을 부른다. f는 { w, h, c, cv } 도트 격자 화면이다. */
export function drawScene(name, f, t, opts = {}) {
  ({ cover, cut1, cut2, cut3 })[name](f, t, opts);
}
