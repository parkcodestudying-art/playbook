/* eslint-disable */
// @ts-nocheck
/*
 * 보스 넷, 보스의 공격과 보스전 아이템, 맞는 순간과 보스 체력 표시.
 * docs/specs/boss-battle-and-endings/prototype.html의 `new/bosses.js` 구간을 그대로 옮겼습니다.
 * 그림이 바뀌지 않게 하려고 형식 검사와 린트는 끄고, 게임 규칙 쪽에서 얇은 껍데기로 감쌉니다.
 */
import { C, F, G, INK, R, boxed, put, spr, tw, txt } from "./pixel-art";
import { cel, mix, sub } from "./kit";
import { chiefHead, clientHead, teamHead } from "./heads";

export const BOSS_NAME = { team: "팀장", chief: "부장", client: "고객사", issue: "긴급 이슈" };
export const flat = (g) => {
  const v = C(INK);
  for (let i = 0;i < g.d.length; i++)
    if (g.d[i] && g.d[i] !== v)
      g.d[i] = mix(g.d[i], C("#ffffff"), 0.72);
  return g;
};
export const team = (mood, n) => sub(72, 78, (g) => {
  const K = ["#4a5278", "#2c3256", "#7f8abb"];
  for (const [x, w] of [[27, 5], [40, 5]])
    g.poly([[x, 70], [x + w, 70], [x + w / 2 + (n ? 1 : -1), 77 - n]], "#ffb52e").poly([[x + 1, 70], [x + w - 1, 70], [x + w / 2, 73]], "#fff3b0");
  cel(g, K, (t, c) => t.r(34, 58, 5, 8, c).poly([[22, 66], [51, 66], [53, 69], [20, 69]], c).e(23, 69, 3, 3, c).e(36, 70, 3, 3, c).e(50, 69, 3, 3, c));
  cel(g, K, (t, c) => t.poly([[18, 30], [54, 30], [57, 58], [15, 58]], c), { d: 2, l: 2 });
  const V = ["#3d6fc4", "#274a8c", "#6f9ce8"];
  cel(g, V, (t, c) => t.poly([[20, 46], [27, 41], [45, 41], [52, 46], [54, 60], [18, 60]], c), { d: 2 });
  g.poly([[31, 41], [41, 41], [36, 48]], "#fffaf0").r(36, 48, 1, 12, "#c9d4ff");
  g.l(30, 42, 34, 52, "#ffcf3e").l(42, 42, 37, 52, "#ffcf3e");
  g.b(boxed(["wwwwwww", "wbbwggw", "wbbwwww", "wwwwggw"], { w: "#ffffff", b: "#f0a878", g: "#9fa5cc" }), 31, 51);
  cel(g, K, (t, c) => t.r(12, 54, 9, 4, c).r(51, 54, 9, 4, c));
  g.b(teamHead(mood), 14, 2);
  if (mood === "atk") {
    cel(g, V, (t, c) => t.l(20, 48, 10, 43, c, 5));
    cel(g, ["#e8323c", "#a81c34", "#ff9a8a"], (t, c) => t.poly([[3, 30], [8, 29], [8, 47], [3, 46]], c).r(1, 28, 8, 5, c).r(1, 44, 8, 5, c), { d: 1 });
    g.r(6, 37, 5, 5, "#ffd9b0").r(6, 42, 5, 1, INK);
  } else {
    cel(g, V, (t, c) => t.l(20, 49, 12, 54, c, 5));
    cel(g, ["#f4f0e4", "#c9cde6", "#ffffff"], (t, c) => t.poly([[5, 42], [13, 42], [12, 55], [6, 55]], c), { d: 1, over: (t) => t.r(5, 46, 8, 4, "#2f9a6a").r(5, 41, 8, 2, "#4a5278") });
    g.r(11, 50, 4, 4, "#ffd9b0");
  }
  cel(g, V, (t, c) => t.l(50, 48, 55, 53, c, 5));
  g.r(54, 54, 5, 3, "#ffd9b0");
});
export const chief = (mood, n) => sub(72, 78, (g) => {
  const W = ["#fff6e6", "#d3cbdc", "#ffffff"], U = ["#9a6238", "#6a3f24", "#c48a58"];
  cel(g, U, (t, c) => t.poly([[22, 50], [30, 43], [52, 43], [60, 50], [62, 64], [20, 64]], c), { d: 2 });
  g.poly([[35, 43], [47, 43], [41, 56]], "#fffaf0");
  cel(g, ["#58b04a", "#2f7a38", "#8fd878"], (t, c) => t.poly([[39, 43], [44, 43], [43, 47], [45, 58], [41, 61], [37, 57], [40, 47]], c), { d: 1 });
  g.b(chiefHead(mood), 18, 2);
  if (mood === "atk") {
    cel(g, U, (t, c) => t.l(24, 52, 14, 45, c, 5));
  } else
    cel(g, U, (t, c) => t.l(24, 52, 18, 56, c, 5));
  {
    const px = mood === "atk" ? 6 : 12, py = mood === "atk" ? 30 : 42;
    cel(g, ["#2c2a44", "#1b1930", "#5a5880"], (t, c) => t.r(px, py, 11, 17, c), { d: 1, over: (t) => t.r(px + 1, py + 2, 8, 12, "#ffe03a").r(px + 2, py + 4, 5, 1, "#4a3410").r(px + 2, py + 6, 6, 1, "#4a3410").r(px + 2, py + 9, 4, 1, "#4a3410") });
    g.r(px + 8, py + 10, 4, 5, "#ff9d78");
  }
  cel(g, W, (t, c) => t.poly([[6, 60], [64, 58], [71, 52], [70, 66], [62, 74], [16, 74], [7, 68]], c), { d: 3, l: 1, over: (t) => t.r(16, 68, 46, 2, "#f2604a").l(40, 62, 56, 61, "#d3cbdc", 2).l(44, 65, 60, 64, "#d3cbdc", 2) });
  cel(g, W, (t, c) => t.e(9, 47, 7.5, 7, c).poly([[5, 50], [14, 50], [17, 64], [6, 64]], c), { d: 2 });
  cel(g, ["#ff9a2e", "#cf6a1e", "#ffc46c"], (t, c) => t.poly([[0, 48], [7, 46], [8, 52], [1, 52]], c), { d: 1 });
  g.r(6, 43, 3, 4, INK).r(6, 43, 1, 1, "#ffffff").l(4, 40, 10, 42, INK, 1);
  for (let i = 0;i < 5; i++)
    g.r(12 + i * 11 + (n ? 3 : 0), 75 + (i & 1), 7, 1, "#bfe8ff");
});
export const client = (mood, n) => sub(72, 78, (g) => {
  const P = ["#7a3a8c", "#4e2260", "#b070c4"], K = ["#34345a", "#1e1e3c", "#6a6ca0"];
  cel(g, P, (t, c) => t.poly([[22, 48], [30, 43], [48, 43], [56, 48], [58, 62], [20, 62]], c), { d: 2 });
  g.poly([[33, 43], [45, 43], [39, 54]], "#fff0de").r(38, 50, 3, 12, "#fff6e6");
  g.e(43, 57, 1.4, 1.4, "#ffd24a");
  for (let i = 0;i < 5; i++)
    g.r(33 + i * 3, 44 + (i === 2 ? 2 : i % 4 ? 1 : 0), 2, 2, "#ffffff");
  g.b(clientHead(mood), 16, 1);
  const paper = (x, y) => g.b(boxed(["wwwwwwwwwww", "wrrrrrrrwww", "wwwwwwwwwww", "wgggggggggw", "wwrwwwwwrww", "wggrggggrgw", "wwwwrwwrwww", "wgggwrrgggw", "wwwwwwwwwww", "vvvvvvvvvvv"], { w: "#fffaf0", v: "#c9cde6", r: "#e8323c", g: "#9fa5cc" }), x, y);
  if (mood === "atk") {
    cel(g, P, (t, c) => t.l(24, 51, 12, 46, c, 5));
    paper(0, 33);
    paper(3, 37);
    g.r(9, 45, 5, 4, "#ffe0c4");
  } else {
    cel(g, P, (t, c) => t.l(24, 51, 16, 55, c, 5));
    paper(6, 43);
    g.r(14, 52, 5, 4, "#ffe0c4");
  }
  cel(g, K, (t, c) => t.poly([[0, 68], [2, 61], [14, 58], [64, 58], [71, 62], [71, 72], [0, 72]], c), { d: 3, l: 2, over: (t) => {
    t.r(16, 64, 54, 1, "#1e1e3c").r(40, 60, 1, 11, "#1e1e3c").r(44, 66, 5, 1, "#c9cde6").r(0, 64, 5, 4, "#fff3b0").r(66, 63, 5, 3, "#ff5a5a").r(6, 69, 6, 2, "#c9cde6");
  } });
  for (const x of [16, 58]) {
    cel(g, ["#2a2a44", "#16162c", "#4a4a70"], (t, c) => t.e(x, 72, 6, 5.5, c), { d: 1 });
    g.e(x, 72, 3, 2.8, "#c9cde6").e(x, 72, 1.2, 1.2, "#4a4a70");
    if (n)
      g.r(x - 2, 71, 1, 1, INK);
    else
      g.r(x + 1, 73, 1, 1, INK);
  }
  g.poly([[0, 64], [-1, 68], [0, 68]], "#fff3b0");
});
export const issue = (mood, n) => sub(72, 78, (g) => {
  const B = ["#7c2346", "#4c1232", "#b83a62"], hurt = mood === "hurt", atk = mood === "atk";
  for (const [x, d, c] of [[18, -8, "#3bd6a0"], [28, -3, "#ffcf3e"], [38, 2, "#4fa8ff"], [48, 6, "#ff6ab0"], [55, 11, "#3bd6a0"]]) {
    const w = (n ? 2 : -2) * (d < 0 ? 1 : -1);
    g.l(x, 52, x + d / 2 + w, 63, INK, 4).l(x + d / 2 + w, 63, x + d, 73, INK, 4).l(x + 1, 52, x + d / 2 + w + 1, 63, c, 2).l(x + d / 2 + w + 1, 63, x + d + 1, 73, c, 2);
    g.b(boxed(["sss", "sss", "s.s"], { s: "#c9cde6" }), x + d - 1, 72);
  }
  for (const s of [-1, 1])
    cel(g, ["#ffd75a", "#d98a2a", "#fff3b0"], (t, c) => t.poly(s < 0 ? [[16, 16], [8, 2], [25, 11]] : [[56, 16], [64, 2], [47, 11]], c), { d: 1 });
  cel(g, B, (t, c) => t.poly([[10, 12], [62, 12], [64, 14], [64, 53], [62, 56], [10, 56], [8, 53], [8, 14]], c), { d: 3, l: 2 });
  g.r(10, 14, 52, 11, "#e8323c").r(10, 14, 52, 1, "#ff8a7a").r(10, 24, 52, 1, "#8d1430");
  txt(g, "긴급!", 13, 14, "#ffffff");
  g.r(50, 16, 8, 7, "#ffffff").l(52, 17, 56, 21, "#e8323c").l(56, 17, 52, 21, "#e8323c");
  g.r(12, 27, 48, 25, "#1c0f2c");
  for (let y = 28;y < 52; y += 3)
    g.r(12, y, 48, 1, "#2a1640");
  for (const [x, y, w] of [[13, 29, 7], [13, 32, 4], [53, 46, 6], [55, 49, 4], [13, 48, 5]])
    g.r(x, y, w, 1, "#3bd6a0");
  if (hurt) {
    g.l(29, 29, 41, 39, "#ff5a6a", 2).l(41, 29, 29, 39, "#ff5a6a", 2);
    g.l(22, 47, 28, 44, "#3bd6a0").l(28, 44, 34, 48, "#3bd6a0").l(34, 48, 40, 44, "#3bd6a0").l(40, 44, 48, 47, "#3bd6a0");
  } else {
    g.e(36, 35, 13, 7.5, "#ff5a6a").e(36, 35, 11.5, 6.4, "#fff6e6").e(33, 35.5, 5.4, 5.4, atk ? "#ff3b3b" : "#ffb52e").e(33, 35.5, 2 + (atk ? 0 : 0.6), 4.6, "#1c0f2c").r(31, 32, 2, 2, "#ffffff");
    g.poly([[20, 27], [34, 31], [34, 28], [22, 25]], "#7c2346").poly([[52, 27], [38, 31], [38, 28], [50, 25]], "#7c2346");
    const my = 44, h = atk ? 8 : 5;
    g.r(20, my, 32, h, "#ff5a6a").r(21, my + 1, 30, h - 2, "#5c1424");
    for (let x = 21;x < 50; x += 4) {
      g.poly([[x, my + 1], [x + 4, my + 1], [x + 2, my + 4]], "#ffffff");
      if (atk)
        g.poly([[x, my + h - 1], [x + 4, my + h - 1], [x + 2, my + h - 4]], "#e4dff4");
    }
  }
  const s = g.d.slice();
  for (const [y, h, o] of n ? [[20, 2, 4], [41, 3, -5]] : [[30, 2, -4], [50, 2, 5]])
    for (let j = y;j < y + h; j++)
      for (let x = 0;x < 72; x++) {
        const q = x - o;
        g.d[j * 72 + x] = q >= 0 && q < 72 ? s[j * 72 + q] : 0;
      }
});
export const ART = { team, chief, client, issue };
export function drawBoss(f, o) {
  const n = F(o.t * 5) & 1, hurt = o.mood === "hurt", cv = spr(`nb:${o.kind}:${o.mood}${n}${hurt && F(o.t * 16) & 1 ? "w" : ""}`, () => {
    const g = ART[o.kind](o.mood, n);
    return hurt && F(o.t * 16) & 1 ? flat(g) : g;
  });
  const x = R(o.x - 36 + (hurt ? Math.sin(o.t * 60) * 2 : 0)), y = R(o.y - 39 + Math.sin(o.t * 3) * 2);
  if (o.spin) {
    const c = f.c;
    c.save();
    c.translate(R(o.x), R(o.y));
    c.rotate(R(o.spin * 8) / 8 * Math.PI / 2);
    c.drawImage(cv, -36, -39);
    c.restore();
  } else
    put(f, cv, x, y);
}
export const bossSprite = (kind, mood, n) => ART[kind](mood, n);
export const revision = (n) => sub(34, 34, (g) => {
  cel(g, ["#fffaf0", "#c9cde6", "#ffffff"], (t, c) => t.poly(n ? [[6, 4], [27, 2], [29, 28], [8, 30]] : [[4, 5], [26, 3], [30, 28], [9, 31]], c), { d: 2 });
  g.r(7, 5, 20, 12, "#e8323c");
  txt(g, "수정", 8, 6, "#ffffff");
  for (let i = 0;i < 4; i++)
    g.r(11 + (i & 1), 19 + i * 3, 14 - i * 2, 1, "#9fa5cc");
  g.l(11, 26, 25, 18, "#e8323c", 2).l(12, 18, 24, 27, "#e8323c", 2);
  if (n)
    g.r(31, 9, 3, 1, "#fff6e0").r(31, 17, 3, 1, "#fff6e0");
  else
    g.r(30, 12, 4, 1, "#fff6e0").r(31, 22, 3, 1, "#fff6e0");
});
export const alertShot = (n) => sub(36, 34, (g) => {
  cel(g, n ? ["#ff3b3b", "#a81c34", "#ff9a8a"] : ["#ffcf3e", "#d98a1e", "#fff3b0"], (t, c) => t.poly([[17, 1], [33, 29], [1, 29]], c), { d: 2, l: 1 });
  const k = n ? "#ffffff" : "#3a1430";
  g.poly([[15, 10], [20, 10], [19, 20], [16, 20]], k).r(16, 22, 3, 3, k);
});
export function drawShot(f, o) {
  const n = F(o.age * 12) & 1, x = R(o.x), y = R(o.y);
  if (o.kind === "paper")
    put(f, spr("ns:p" + n, () => revision(n)), x - 17, y - 17);
  else if (o.kind === "alert")
    put(f, spr("ns:a" + n, () => alertShot(n)), x - 17, y - 16);
}
export const ICON = {
  report: (g) => {
    cel(g, ["#fffaf0", "#c9cde6", "#ffffff"], (t, c) => t.r(6, 4, 13, 16, c), { d: 1 });
    g.r(8, 7, 9, 1, "#8d98c4").r(8, 9, 7, 1, "#8d98c4");
    g.e(14, 15, 4, 4, "#e8323c").e(14, 15, 2.8, 2.8, "#fffaf0").l(12, 15, 13, 16, "#e8323c").l(13, 16, 16, 13, "#e8323c");
  },
  leave: (g) => {
    cel(g, ["#fff3da", "#d9b896", "#ffffff"], (t, c) => t.r(3, 7, 19, 12, c), { d: 1 });
    g.l(3, 7, 12, 14, "#c08a68").l(21, 7, 12, 14, "#c08a68");
    g.e(12, 14, 3.4, 3.4, "#e8323c").r(11, 12, 2, 4, "#fff3da");
    g.e(20, 5, 2.6, 2.6, "#ffcf3e");
  },
  contract: (g) => {
    cel(g, ["#ffe9b0", "#d9a860", "#fff8de"], (t, c) => t.r(5, 5, 15, 14, c).e(5, 5, 2, 2, c).e(20, 19, 2, 2, c), { d: 1 });
    g.r(8, 8, 9, 1, "#a8763c").r(8, 10, 9, 1, "#a8763c").r(8, 12, 6, 1, "#a8763c");
    g.e(16, 16, 3.2, 3.2, "#c9283c").e(16, 16, 1.6, 1.6, "#ffcf3e");
  },
  hotfix: (g) => {
    cel(g, ["#b9c4e4", "#7a86b4", "#ffffff"], (t, c) => t.poly([[5, 4], [17, 4], [20, 8], [17, 11], [5, 11]], c), { d: 1 });
    cel(g, ["#ff8a3c", "#c2501e", "#ffc07a"], (t, c) => t.r(10, 11, 4, 11, c), { d: 1 });
    g.poly([[20, 12], [16, 18], [19, 18], [17, 23], [23, 16], [20, 16]], "#ffe03a");
  }
};
export const WEAPON = { team: "report", chief: "leave", client: "contract", issue: "hotfix" };
export const iconSprite = (k) => sub(26, 26, ICON[k]);
export function drawWeapon(f, o) {
  const n = F(o.t * 6) % 4, x = R(o.x), y = R(o.y + Math.sin(o.t * 5) * 2);
  put(f, spr("nw:ray" + n, () => {
    const g = new G(50, 50);
    for (let i = 0;i < 8; i++) {
      const a = i / 8 * 6.283 + n * 0.196, L = i & 1 ? 19 : 23;
      g.poly([[25 + Math.cos(a - 0.14) * 13, 25 + Math.sin(a - 0.14) * 13], [25 + Math.cos(a) * L, 25 + Math.sin(a) * L], [25 + Math.cos(a + 0.14) * 13, 25 + Math.sin(a + 0.14) * 13]], i & 1 ? "#ffb52e" : "#fff3b0");
    }
    return g;
  }), x - 25, y - 25);
  put(f, spr("nw:" + o.kind, () => sub(34, 34, (g) => {
    cel(g, ["#ffcf3e", "#d98a1e", "#fff6c4"], (t, c) => t.e(17, 17, 15, 15, c), { d: 1, l: 1 });
    g.e(17, 17, 12.5, 12.5, "#2a3566").e(16.5, 16, 11.5, 11, "#3d4f96");
    g.b(iconSprite(o.kind), 5, 5);
  })), x - 17, y - 17);
}
export function drawThrown(f, o) {
  for (let i = 1;i < 5; i++) {
    f.c.fillStyle = i < 3 ? "#fff3b0" : "#ffb52e";
    f.c.fillRect(R(o.x - o.vx * i * 6), R(o.y - o.vy * i * 6), 6 - i, 6 - i);
  }
  const q = F(o.t * 18) & 3, cv = spr("nt:" + o.kind, () => iconSprite(o.kind)), c = f.c;
  c.save();
  c.translate(R(o.x), R(o.y));
  c.rotate(q * Math.PI / 2);
  c.drawImage(cv, -13, -13);
  c.restore();
}
export function drawImpact(f, o) {
  const k = o.age / 0.4;
  if (k >= 1)
    return;
  const n = Math.min(2, F(k * 3));
  put(f, spr("ni:" + n, () => {
    const g = new G(64, 64), r = [18, 27, 30][n];
    const star = (q) => Array.from({ length: 20 }, (_, i) => {
      const a = i / 20 * 6.283, d = (i & 1 ? 0.5 : 1) * q;
      return [32 + Math.cos(a) * d, 32 + Math.sin(a) * d];
    });
    g.poly(star(r), "#ffb52e").poly(star(r * 0.74), "#fff3b0");
    if (n < 2)
      g.poly(star(r * 0.45), "#ffffff");
    else
      g.poly(star(r * 0.66), 0);
    return g;
  }), o.x - 32, o.y - 32);
  for (let i = 0;i < 9; i++) {
    const a = i * 0.7 + 0.3, d = 12 + k * 34;
    f.c.fillStyle = ["#ffffff", "#ffcf3e", "#e8323c"][i % 3];
    f.c.fillRect(R(o.x + Math.cos(a) * d), R(o.y + Math.sin(a) * d + k * k * 14), 3, 3);
  }
}
export function drawBossBar(f, o) {
  const name = BOSS_NAME[o.kind], w = 92, wide = f.w >= 280, x = wide ? R(f.w / 2 - w / 2) : 4, y = wide ? 17 : 29;
  put(f, spr(`bb:${o.kind}:${o.hp}:${o.max}:${o.flash ? 1 : 0}`, () => sub(w, 17, (g) => {
    const nw = tw(name) + 7, seg = F((w - nw - 5) / o.max);
    g.r(1, 1, w - 2, 15, "#2a2444");
    g.r(1, 1, nw, 15, "#e02f3a").r(1, 1, nw, 1, "#ff8a7a").r(1, 15, nw, 1, "#a81c34");
    txt(g, name, 4, 3, "#ffffff");
    for (let i = 0;i < o.max; i++) {
      const sx = nw + 3 + i * seg, on = i < o.hp, c = on ? o.flash ? "#ffffff" : o.hp === 1 ? "#ff5a3c" : "#ffb52e" : "#4a4668";
      g.r(sx, 5, seg - 2, 7, c);
      if (on && !o.flash)
        g.r(sx, 5, seg - 2, 2, o.hp === 1 ? "#ff9a7a" : "#ffe27a").r(sx, 11, seg - 2, 1, o.hp === 1 ? "#b3243c" : "#c9781e");
    }
    g.o(INK);
  })), x, y);
}

export const DOT_SHOTS = ["paper", "alert"];
