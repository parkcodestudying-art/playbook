/* eslint-disable */
// @ts-nocheck
/*
 * 주인공과 보스 셋의 머리 그림. 표정마다 다시 찍습니다.
 * docs/specs/boss-battle-and-endings/prototype.html의 `new/heads.js` 구간을 그대로 옮겼습니다.
 * 그림이 바뀌지 않게 하려고 형식 검사와 린트는 끄고, 게임 규칙 쪽에서 얇은 껍데기로 감쌉니다.
 */
import { cel, sub } from "./kit";
import { INK, R } from "./pixel-art";

export const SKIN = ["#ffd0a0", "#eda67c", "#ffe2bd"];
export const HAIR = ["#4a3038", "#33202c", "#75504e"];
export const SHIRT = ["#fffaf0", "#c9cde6", "#ffffff"];
export const TIE = ["#ef3f46", "#b3243c", "#ff7a72"];
export const PANTS = ["#3f5fae", "#2c4183", "#5c7fd0"];
export const heroHead = (mood, tx = 0) => sub(44, 50, (g) => {
  const cx = 22, cy = 28;
  cel(g, HAIR, (t, c) => t.e(cx - tx * 0.3, cy - 3, 18, 17, c).e(cx - tx * 0.3, cy + 2, 17, 11, c), { d: 3 });
  for (const s of [-1, 1])
    cel(g, SKIN, (t, c) => t.e(cx + s * 15.5 + tx * 0.3, cy + 5, 3.2, 4.2, c), { d: 1 });
  cel(g, SKIN, (t, c) => t.e(cx + tx * 0.5, cy + 3, 14.5, 12.5, c).e(cx + tx * 0.5, cy + 8, 11.5, 8.5, c), { d: 2, l: 0 });
  cel(g, HAIR, (t, c) => t.poly([[4, 20], [6, 11], [12, 5], [22, 3], [33, 5], [39, 12], [40, 21], [37, 26], [35, 19], [31, 15], [30, 22], [25, 15], [22, 23], [17, 15], [13, 22], [10, 18], [8, 27], [5, 25]].map(([x, y]) => [x + (y > 12 ? tx * 0.4 : 0), y + 4]), c).poly([[16, 10], [11, 3], [21, 7], [25, 1], [29, 9]], c), { d: 1, l: 2, over: (t) => t.r(11, 13, 5, 2, HAIR[2]).r(9, 15, 3, 3, HAIR[2]).r(18, 12, 6, 1, HAIR[2]).r(28, 12, 4, 1, HAIR[2]) });
  const L = cx - 7 + tx, Rr = cx + 6 + tx, ey = cy + 2, bag = "#c98a8e";
  const brow = (a, b) => {
    g.l(L - 3, ey - 5 + a, L + 2, ey - 5 + b, HAIR[1]).l(L - 3, ey - 4 + a, L + 2, ey - 4 + b, HAIR[1]);
    g.l(Rr - 1, ey - 5 + b, Rr + 4, ey - 5 + a, HAIR[1]).l(Rr - 1, ey - 4 + b, Rr + 4, ey - 4 + a, HAIR[1]);
  };
  const eyes = (fn) => [L, Rr].forEach((x, i) => fn(x, i));
  const blush = () => g.r(L - 5, ey + 7, 4, 2, "#f7a58c").r(Rr + 3, ey + 7, 4, 2, "#f7a58c");
  const M = cx + tx, my = cy + 12;
  if (mood === "cry") {
    brow(2, -1);
    eyes((x) => g.r(x - 2, ey, 5, 6, INK).r(x - 1, ey + 1, 2, 2, "#ffffff").r(x + 1, ey + 4, 1, 1, "#9fd8ff").r(x - 2, ey + 5, 5, 2, "#bfe8ff").r(x - 1, ey + 5, 3, 1, "#ffffff"));
    g.r(M - 4, my - 1, 8, 1, "#8f4a44").r(M - 5, my, 2, 1, "#8f4a44").r(M + 3, my, 2, 1, "#8f4a44").r(M - 1, my + 2, 3, 1, "#eda67c");
    blush();
  } else if (mood === "dead") {
    brow(0, 1);
    eyes((x) => g.r(x - 3, ey, 7, 5, "#ffffff").r(x - 3, ey - 1, 7, 1, INK).r(x - 4, ey, 1, 2, INK).r(x, ey + 1, 2, 3, INK).r(x - 3, ey + 5, 7, 1, bag).r(x - 2, ey + 7, 5, 1, bag));
    g.r(M - 3, my, 6, 1, "#8f4a44").r(M + 3, my + 1, 1, 1, "#8f4a44").r(M - 4, my + 1, 1, 1, "#8f4a44");
  } else if (mood === "tired") {
    brow(1, 0);
    eyes((x, i) => g.r(x - 3, ey + 1, 7, 2, INK).r(x - 2, ey + 3, 5, 2, i ? "#ffffff" : "#ffffff").r(x, ey + 3, 2, 2, INK).r(x - 2, ey + 5, 5, 1, bag).r(x - 1, ey + 7, 4, 1, bag));
    g.r(M - 2, my, 5, 1, "#8f4a44").r(M - 3, my + 1, 1, 1, "#8f4a44").r(M + 3, my + 1, 1, 1, "#8f4a44");
  } else if (mood === "panic") {
    brow(1, -2);
    eyes((x) => g.r(x - 3, ey - 1, 7, 7, INK).r(x - 2, ey, 5, 5, "#ffffff").r(x, ey + 2, 2, 2, INK));
    g.e(M + 0.5, my + 0.5, 4, 3.4, INK).e(M + 0.5, my + 0.5, 3, 2.4, "#8d2f3d").r(M - 1, my + 1, 3, 2, "#ff7a6a");
    g.r(L - 5, ey + 6, 2, 3, "#9fb4e8").r(L - 2, ey + 7, 1, 3, "#9fb4e8");
  } else if (mood === "sleep") {
    eyes((x) => g.r(x - 3, ey + 2, 1, 1, INK).r(x - 2, ey + 3, 5, 1, INK).r(x + 3, ey + 2, 1, 1, INK).r(x - 2, ey + 4, 1, 1, INK).r(x + 2, ey + 4, 1, 1, INK));
    g.r(L - 3, ey - 4, 5, 1, HAIR[1]).r(Rr, ey - 4, 5, 1, HAIR[1]);
    g.r(M - 3, my - 1, 1, 1, "#8f4a44").r(M - 2, my, 5, 1, "#8f4a44").r(M + 3, my - 1, 1, 1, "#8f4a44");
    blush();
  }
});
export const teamHead = (mood = "idle") => sub(44, 46, (g) => {
  const H = ["#2c3a5e", "#1d2744", "#5c78a8"], S = ["#ffd9b0", "#e8a882", "#ffeacb"];
  cel(g, H, (t, c) => t.e(22, 19, 17, 15, c).r(5, 18, 34, 9, c), { d: 2 });
  for (const s of [-1, 1])
    cel(g, S, (t, c) => t.e(22 + s * 15.5, 25, 3, 4, c), { d: 1 });
  cel(g, S, (t, c) => t.e(22, 22, 14.5, 12, c).poly([[8, 22], [36, 22], [34, 32], [28, 39], [16, 39], [10, 32]], c), { d: 2, l: 0 });
  cel(g, H, (t, c) => t.poly([[5, 22], [5, 12], [11, 5], [22, 2], [33, 4], [39, 12], [39, 22], [36, 19], [34, 13], [24, 13], [14, 10], [10, 14], [8, 22]], c), { d: 1, l: 2, over: (t) => t.l(14, 10, 17, 4, H[1]).l(19, 6, 30, 6, H[2]).l(21, 8, 33, 9, H[2]) });
  const M = "#8d2f3d";
  if (mood === "hurt") {
    for (const x of [14, 29])
      g.l(x - 2, 21, x + 2, 25, INK, 1).l(x + 2, 21, x - 2, 25, INK, 1);
    g.e(22, 33, 5, 3, INK).e(22, 33, 4, 2, M);
  } else {
    for (const x of [14, 29]) {
      g.r(x - 5, 20, 11, 8, INK).r(x - 4, 21, 9, 6, mood === "atk" ? "#ffffff" : "#dff4ff");
      if (mood === "atk")
        g.r(x - 1, 22, 3, 4, INK);
      else
        g.l(x - 3, 25, x, 22, "#ffffff", 2).r(x - 1, 23, 3, 1, INK).r(x - 2, 24, 1, 1, INK).r(x + 2, 24, 1, 1, INK);
    }
    g.r(20, 22, 4, 1, INK);
    g.l(9, 17, 17, mood === "atk" ? 18 : 16, H[1], 2).l(26, mood === "atk" ? 18 : 15, 34, mood === "atk" ? 16 : 16, H[1], 2);
    if (mood === "atk")
      g.poly([[15, 31], [29, 31], [27, 37], [17, 37]], INK).poly([[16, 32], [28, 32], [26, 36], [18, 36]], M).r(17, 32, 10, 1, "#ffffff").r(19, 35, 6, 1, "#ff7a6a");
    else
      g.poly([[15, 31], [30, 31], [27, 36], [18, 36]], INK).poly([[16, 32], [29, 32], [26, 35], [19, 35]], "#ffffff").r(22, 32, 1, 3, "#c9cde6");
  }
  g.r(21, 28, 3, 1, S[1]);
  cel(g, ["#4a5278", "#2c3256", "#8d98c4"], (t, c) => t.e(5.5, 25, 3.4, 5, c), { d: 1 });
  g.l(6, 30, 13, 36, INK).l(6, 31, 13, 37, "#8d98c4").r(12, 35, 4, 3, INK).r(13, 36, 2, 1, "#ff5a5a");
});
export const chiefHead = (mood = "idle", tieBand = false) => sub(46, 46, (g) => {
  const S = ["#ff9d78", "#d96f50", "#ffc6a0"], H = "#3b2a3e";
  for (const s of [-1, 1])
    cel(g, S, (t, c) => t.e(23 + s * 18, 25, 3.6, 4.8, c), { d: 1 });
  cel(g, S, (t, c) => t.e(23, 19, 16, 16, c).e(23, 29, 18, 11.5, c), { d: 3, l: 1, over: (t) => t.r(12, 8, 6, 2, "#fff3e2").r(10, 10, 3, 3, "#fff3e2") });
  for (const s of [-1, 1])
    cel(g, [H, "#2a1c30", "#5d4660"], (t, c) => t.poly(s < 0 ? [[4, 26], [4, 14], [8, 10], [8, 22]] : [[42, 26], [42, 14], [38, 10], [38, 22]], c), { d: 1 });
  for (const k of [0, 2, 4]) {
    let py = 10 - k;
    for (let x = 36;x >= 12 + k * 2; x--) {
      const u = (36 - x) / 24, y = R(10 - k - Math.sin(u * 2.7) * 5 + u * 2);
      g.l(x + 1, py, x, y, H);
      py = y;
    }
  }
  if (tieBand) {
    cel(g, ["#58b04a", "#2f7a38", "#8fd878"], (t, c) => t.poly([[5, 13], [23, 10], [41, 13], [41, 17], [23, 14], [5, 17]], c).poly([[38, 14], [45, 20], [43, 33], [39, 27]], c), { d: 1 });
  } else if (mood === "atk")
    g.s(["rr.rr", "r...r", ".....", "r...r", "rr.rr"], 32, 7, { r: "#e02f3a" });
  if (mood === "hurt") {
    for (const x of [14, 31])
      g.l(x - 3, 19, x + 2, 24, INK, 2).l(x + 2, 19, x - 3, 24, INK, 2);
  } else if (mood === "drunk") {
    for (const x of [13, 30])
      g.l(x - 3, 24, x, 21, INK, 2).l(x, 21, x + 3, 24, INK, 2);
    g.r(7, 27, 6, 3, "#f2604a").r(34, 27, 6, 3, "#f2604a").l(9, 17, 17, 16, H, 2).l(28, 16, 36, 17, H, 2);
  } else {
    const a = mood === "atk" ? 1 : 0;
    for (const x of [14, 31])
      g.r(x - 4, 20, 8, 6 + a, INK).r(x - 3, 21, 6, 4 + a, "#ffffff").r(x - 2, 22, 2, 3, INK);
    g.l(8, 15 - a, 18, 19, H, 3).l(37, 15 - a, 27, 19, H, 3);
  }
  cel(g, ["#f2604a", "#b8402f", "#ffa088"], (t, c) => t.e(22.5, 28, 5, 4.2, c), { d: 1 });
  cel(g, [H, "#2a1c30", "#5d4660"], (t, c) => t.poly([[10, 35], [15, 31], [22, 32], [30, 31], [35, 35], [29, 35], [23, 34], [16, 35]], c), { d: 1 });
  if (mood === "atk" || mood === "hurt")
    g.e(22.5, 37, 6, 2.8, INK).e(22.5, 37, 5, 1.8, "#8d2f3d").r(19, 35, 7, 1, "#ffffff");
  else if (mood === "drunk")
    g.e(22.5, 37, 5.5, 2.5, INK).e(22.5, 37, 4.5, 1.6, "#8d2f3d").r(20, 38, 5, 1, "#ff7a6a");
  else
    g.r(18, 37, 9, 1, "#8d2f3d");
});
export const clientHead = (mood = "idle") => sub(46, 46, (g) => {
  const H = ["#5a2a62", "#3a1844", "#9a5aa4"], S = ["#ffe0c4", "#e8ae92", "#fff0de"];
  cel(g, H, (t, c) => t.e(23, 18, 19, 16, c).poly([[4, 18], [42, 18], [44, 38], [35, 40], [11, 40], [2, 38]], c), { d: 3 });
  cel(g, S, (t, c) => t.e(23, 22, 13.5, 11, c).poly([[10, 22], [36, 22], [34, 32], [26, 40], [20, 40], [12, 32]], c), { d: 2, l: 0 });
  cel(g, H, (t, c) => t.poly([[5, 24], [5, 12], [12, 5], [23, 2], [34, 5], [41, 12], [41, 24], [38, 36], [35, 34], [36, 18], [10, 18], [11, 34], [8, 36]], c), { d: 1, l: 2, over: (t) => {
    t.l(10, 10, 17, 7, H[2], 2).l(20, 6, 30, 6, H[2]).r(9, 11, 28, 1, H[0]);
    for (let x = 12;x < 36; x += 4)
      t.r(x, 13, 1, 5, H[1]);
  } });
  g.e(8, 36, 2, 2, "#ffd24a").r(7, 35, 1, 1, "#fffbe0").e(38, 36, 2, 2, "#ffd24a").r(37, 35, 1, 1, "#fffbe0");
  const dy = mood === "hurt" ? 5 : 0;
  if (dy)
    for (const x of [15, 31])
      g.r(x - 3, 20, 6, 4, "#ffffff").r(x - 1, 21, 2, 2, INK).r(x - 3, 19, 6, 1, INK);
  cel(g, ["#1c1a34", "#100e22", "#1c1a34"], (t, c) => t.poly([[8, 20 + dy], [22, 20 + dy], [21, 27 + dy], [17, 29 + dy], [11, 28 + dy]], c).poly([[24, 20 + dy], [38, 20 + dy], [35, 28 + dy], [29, 29 + dy], [25, 27 + dy]], c).r(21, 21 + dy, 4, 2, c), { d: 1, over: (t) => t.l(11, 25 + dy, 15, 21 + dy, "#b46ad0", 2).l(27, 25 + dy, 31, 21 + dy, "#b46ad0", 2).l(16, 25 + dy, 18, 23 + dy, "#6a4aa0").l(32, 25 + dy, 34, 23 + dy, "#6a4aa0") });
  if (mood === "atk")
    g.e(23, 35, 5, 3.2, INK).e(23, 35, 4.2, 2.4, "#d82848").e(23, 35, 2.6, 1.2, "#5c1424").r(21, 34, 4, 1, "#ffffff");
  else if (mood === "hurt")
    g.r(19, 36, 8, 2, "#d82848").r(20, 35, 2, 1, "#d82848").r(24, 35, 2, 1, "#d82848");
  else
    g.poly([[18, 33], [22, 34], [30, 32], [27, 36], [21, 36]], "#d82848").l(18, 33, 29, 33, "#8d1430").r(22, 35, 4, 1, "#ff7a8a");
});

