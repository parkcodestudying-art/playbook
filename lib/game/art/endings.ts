/* eslint-disable */
// @ts-nocheck
/*
 * 엔딩 그림 다섯 장. 달릴 때와 같은 도트 도구(G)로 한 장씩 새로 그렸습니다.
 * 장면마다 정적인 배경은 한 번만 그려 두고, 타자 치는 손과 김, 숨소리 같은 작은 움직임만 되풀이합니다.
 */
import {
  G, C, F, R, th, rnd, spr, put, tile, open, flush, boxed, bigHead, txt, stars, speck,
  bossArt, L_, OBS, shot, ME, INK, CASE, stripes, soul,
} from './pixel-art';

const SH = '#fffaf0', SHV = '#c9cde6', SK = '#ffd0a0', SKS = '#e59b78';
const PANT = '#3f5fae', PANTS = '#2c4183';

/* ───────── 공용 도구 ───────── */

// 도트 그림을 반시계로 90도 돌린다(누워 있는 얼굴용)
const rotCCW = g => { const o = new G(g.h, g.w); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) o.d[(g.w - 1 - x) * o.w + y] = g.d[y * g.w + x]; return o; };

// 정적 배경 한 장(240x180 도트). 크기가 바뀌면 다시 그린다.
const still = (f, e, key, paint) => f.c.drawImage(tile(e, key, f.w, 180, paint, false), 0, 0);

// 의자에 앉은 주인공의 윗몸. 오른쪽을 본다. 64x66, 머리는 위쪽 42x42
const upper = expr => {
  const g = new G(64, 68);
  L_(g, 64, 68, t => {
    t.poly([[6, 40], [28, 37], [46, 41], [53, 53], [51, 68], [2, 68], [0, 55]], SH)
      .poly([[0, 55], [6, 40], [16, 39], [14, 68], [2, 68]], SHV)
      .r(14, 63, 36, 3, SHV);
  });
  L_(g, 64, 68, t => { // 풀린 넥타이
    t.poly([[26, 39], [33, 41], [32, 48], [38, 64], [31, 68], [26, 61], [27, 48]], '#ef3f46').r(27, 47, 5, 1, '#b3243c');
    stripes(t, 25, 40, 40, 68);
  });
  g.b(bigHead(expr), 6, 0);
  return g;
};

// 키보드 위로 뻗은 팔. 손 높이만 다른 두 장면
const armSprite = lift => spr('arm' + lift, () => {
  const g = new G(46, 34);
  g.l(3, 3, 11, 21, SH, 5).l(11, 21, 36, 21 - lift, SH, 5).l(5, 4, 12, 21, SHV, 2);
  g.e(39, 21 - lift, 3.2, 3, SK).r(36, 22 - lift, 5, 2, SKS);
  return g.o(INK);
});

const steam = (f, t, x, y, n = 3, c = '#e8e4f4') => {
  for (let i = 0; i < n; i++) {
    const u = (t * 0.55 + i / n) % 1, sx = x + Math.sin(u * 9 + i * 2) * 2.2, sy = y - u * 17;
    f.c.fillStyle = c; f.c.fillRect(R(sx), R(sy), u < 0.7 ? 2 : 1, 2);
  }
};

const mug = (c1 = '#fffaf0', c2 = '#c9cde6') => spr('mug' + c1, () => boxed(['.wwwwwwww..', '.wwwwwwwwww', '.wwwwwwwwwv', '.wwwwwwww.v', '.vwwwwwww.v', '.vvwwwwwwvv', '..vvvvvvv..'].map(r => r), { w: c1, v: c2 }));

const glowAt = (g, cx, cy, r, c, k = 0.5) => g.glow(cx, cy, r, c, k);

/* ───────── 1막: 회사로 끌려와 야근 ───────── */
function office(f, e) {
  const t = e.t;
  still(f, e, 'end-office-bg', g => {
    g.r(0, 0, g.w, 140, '#2e3760').bands(0, 128, ['#2b3358', '#313b68', '#2e3760'], 0.5);
    for (let x = 0; x < g.w; x += 20) g.r(x, 0, 1, 128, '#283052'); // 벽 패널 이음매
    g.glow(120, 0, 110, '#fff2c0', 0.14, 0.5);
    // 창: 밤의 도시
    g.r(10, 12, 80, 84, '#c9b8b4').r(13, 15, 74, 78, '#10143a').bands(15, 93, ['#10143a', '#1b2150', '#2a2f68', '#3a3a7c'], 0.4);
    stars(g, 5, 40, 40, ['#7f88cc', '#c9cdf4', '#5d66a8']);
    g.e(66, 32, 7, 7, '#fff3c4').e(70, 30, 6, 6, '#1b2150');
    const q = rnd(77); for (let x = 15; x < 85; x += 7) { const h = 18 + F(q() * 28); g.r(x, 93 - h, 6, h, '#232a58'); for (let y = 93 - h + 2; y < 91; y += 4) if (q() < 0.55) g.r(x + 1, y, 2, 2, q() < 0.7 ? '#ffd878' : '#8fd0e8'); }
    g.r(48, 15, 2, 78, '#c9b8b4').r(13, 52, 74, 2, '#c9b8b4').r(8, 94, 84, 4, '#a89a94');
    // 시계: 밤 11시 48분
    g.e(121, 28, 13, 13, '#2a2f58').e(121, 28, 11.5, 11.5, '#fffaf0');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.p(121 + Math.sin(a) * 9.5, 28 - Math.cos(a) * 9.5, '#34304c'); }
    g.l(121, 28, 121 - 1, 28 - 6, '#34304c').l(121, 28, 121 - 6, 28 + 6, '#ef3f46');
    // 포스트잇과 게시물
    const notes = [['#ffe27a', 150, 20], ['#ff9ab0', 160, 24], ['#8fe0c0', 154, 32], ['#ffe27a', 168, 33]]; for (const [c, x, y] of notes) g.r(x, y, 9, 9, c).r(x + 1, y + 2, 6, 1, '#9a7a30').r(x + 1, y + 5, 5, 1, '#9a7a30');
    g.r(190, 14, 34, 44, '#e9e4f4').r(192, 16, 30, 40, '#fffaf0'); txt(g, '야근', 198, 20, '#e0323c'); g.r(194, 36, 26, 1, '#9fa5cc').r(194, 40, 22, 1, '#9fa5cc').r(194, 44, 24, 1, '#9fa5cc').r(194, 48, 18, 1, '#9fa5cc');
    // 바닥
    g.r(0, 138, g.w, 42, '#232a4a').r(0, 138, g.w, 2, '#3a4272'); speck(g, 4, g.w * 2, 142, 180, '#1d2340', '#2e3660');
  });
  // 의자 등받이
  put(f, spr('office-chair', () => new G(40, 78).e(20, 18, 17, 17, '#4a4668').r(3, 18, 34, 60, '#4a4668').r(3, 18, 5, 60, '#34304c').r(8, 24, 22, 3, '#5d5984').o(INK)), 22, 64);
  const dy = F(t * 1.1) & 1; // 숨 쉬듯 어깨가 오르내린다
  put(f, spr('office-me', () => upper('sad')), 36, 54 + dy);
  // 책상
  still(f, e, 'end-office-desk', g => {
    g.r(0, 126, g.w, 8, '#d98432').r(0, 126, g.w, 2, '#f0a85a').r(0, 134, g.w, 46, '#8a4c2a').r(0, 134, g.w, 2, '#5c3a34').r(8, 142, 70, 34, '#7a4224').r(10, 144, 66, 30, '#8a4c2a').r(40, 156, 8, 3, '#d9a05a');
    g.r(160, 142, 70, 34, '#7a4224').r(162, 144, 66, 30, '#8a4c2a').r(190, 156, 8, 3, '#d9a05a');
    g.r(0, 133, g.w, 1, '#5c3a34');
  });
  // 키보드
  put(f, spr('office-kb', () => { const g = new G(42, 8).r(0, 3, 42, 5, '#8d95ae').r(0, 3, 42, 1, '#c9cde6'); for (let i = 1; i < 21; i++) g.r(i * 2, 4, 1, 2, '#5c6288'); return g.o(INK); }), 92, 118);
  // 모니터: 코드가 흐르는 화면
  put(f, spr('office-mon', () => {
    const g = new G(66, 62).r(0, 0, 66, 50, '#3a3d5c').r(3, 3, 60, 44, '#0f1a2e').r(0, 0, 66, 2, '#5c6288').r(28, 50, 10, 7, '#5c6288').r(18, 57, 30, 5, '#4a4d70');
    g.r(3, 3, 60, 1, '#2e6c8a'); return g.o(INK);
  }), 130, 62);
  { // 화면 글자
    const c = f.c, ox = 133, oy = 65, k = F(t * 6);
    for (let i = 0; i < 9; i++) { const w = 8 + ((i * 7 + k * 3) % 30), ind = (i * 5 + k) % 3 * 4; c.fillStyle = i % 4 === 0 ? '#ffd878' : i % 3 === 0 ? '#8fd0e8' : '#6ae0a0'; c.fillRect(ox + 3 + ind, oy + 3 + i * 4, w, 1); }
    if (F(t * 2.2) & 1) { c.fillStyle = '#ffffff'; c.fillRect(ox + 3 + (k % 7), oy + 39, 3, 2); }
    f.c.save(); f.c.globalAlpha = 1; f.c.restore();
  }
  // 모니터 빛이 번진다
  put(f, spr('office-glow', () => new G(60, 40).glow(30, 20, 28, '#6a9ae8', 0.2, 0.7)), 133, 78);
  // 커피, 서류, 울리는 전화
  put(f, spr('office-cups', () => { const g = new G(50, 24); const cup = (x, y) => g.b(boxed(['.wwwwww.', 'wwwwwwww', 'wwwwwwww', '.wwwwww.', '..wwww..'], { w: '#fffaf0' }), x, y); cup(0, 12); cup(10, 12); cup(5, 6); g.b(boxed(['.hhhhhhh.', 'hhhhhhhhh', 'hhhhhhhhh', '.hhhhhhh.', '..hhhhh..'], { h: '#8a5a3c' }), 22, 8); return g; }), 66, 106);
  put(f, spr('office-papers', () => { const g = new G(36, 40); for (let i = 0; i < 6; i++) g.b(boxed(['wwwwwwwwwwwwwww', 'wgggggggggggwww', 'wwwwwwwwwwwwwww', 'wgggggggwwwwwww', 'vvvvvvvvvvvvvvv'], { w: '#fffaf0', g: '#9fa5cc', v: '#c9cde6' }), (i % 2) * 2, 34 - i * 5 - (i === 5 ? 0 : 0)); return g; }), 200, 90);
  { // 부장님 전화
    const z = F(t * 14) & 1 && F(t) % 3 !== 2;
    put(f, spr('office-ph', () => boxed(['kkkkkkkkkkk', 'kyyyyyyyyRR', 'kyddyddyyRR', 'kyyyyyyyyyk', 'kkkkkkkkkkk'], { k: '#4a4668', y: '#ffe03a', d: '#4a3410', R: '#ff3b3b' })), 176 + (z ? 1 : 0), 120);
  }
  // 타자 치는 손
  const lift = F(t * 7) % 2 ? 3 : 0; put(f, armSprite(lift), 55, 94 + dy);
  put(f, armSprite(F(t * 7 + 1) % 2 ? 0 : 3), 51, 96 + dy);
  steam(f, t, 72, 104, 3);
  steam(f, t, 76, 106, 2, '#c9cde6');
}

/* ───────── 2막: 음식점에서 슬픈 회식 ───────── */
function dinner(f, e) {
  const t = e.t;
  still(f, e, 'end-dinner-bg', g => {
    g.r(0, 0, g.w, 140, '#4a2f2c').bands(0, 130, ['#3e2826', '#4a2f2c', '#563632'], 0.5);
    for (let x = 0; x < g.w; x += 16) g.r(x, 0, 1, 130, '#3a2422'); // 나무 벽
    g.r(0, 100, g.w, 2, '#6c4440');
    // 메뉴판
    const menu = (x, y, w, s) => { g.r(x, y, w, 18, '#1c1c2c').r(x + 1, y + 1, w - 2, 16, '#2c2c44'); txt(g, s, x + 4, y + 4, '#ffe9a8'); };
    menu(8, 14, 52, '삼겹살'); menu(88, 14, 38, '소주'); menu(158, 14, 62, '된장찌개');
    // 붉은 등
    for (const x of [74, 140, 232]) { g.r(x, 0, 1, 12, '#34304c'); g.e(x, 22, 9, 10, '#c23d4c').e(x, 22, 6, 7, '#e8584c').r(x - 4, 12, 8, 2, '#5c1424').r(x - 4, 32, 8, 2, '#5c1424').r(x, 34, 1, 6, '#ffd75a'); g.glow(x, 22, 30, '#ffb07a', 0.22); }
    // 바닥
    g.r(0, 140, g.w, 40, '#3a2a2e').r(0, 140, g.w, 2, '#5c3e3c'); speck(g, 11, g.w, 144, 180, '#2e2024', '#4a3438');
    // 뒤쪽 동료들: 어슴푸레한 실루엣
    const pal = [['#26202c', '#6a4a52'], ['#2c2830', '#8a6a5c']];
    [[84, 66], [140, 72]].forEach(([x, y], i) => { g.e(x + 12, y + 10, 10, 11, '#ffd0a0').e(x + 12, y + 2, 11, 6, pal[i][0]).poly([[x - 6, y + 40], [x - 2, y + 22], [x + 26, y + 22], [x + 30, y + 40]], pal[i][1]).r(x + 8, y + 10, 2, 2, INK).r(x + 15, y + 10, 2, 2, INK).r(x + 10, y + 16, 6, 1, '#8d4a44'); });
  });
  // 식탁: 윗면과 옆면
  still(f, e, 'end-dinner-table', g => {
    g.r(8, 112, 224, 9, '#c98a56').r(8, 112, 224, 2, '#e8b07a').r(8, 121, 224, 3, '#7a4a32').r(20, 124, 8, 56, '#5c3a34').r(212, 124, 8, 56, '#5c3a34').r(8, 124, 224, 1, '#3e2826');
    // 불판
    g.e(120, 111, 22, 4, '#2a2a3a').r(98, 108, 44, 3, '#3e3e52').e(120, 108, 19, 2.5, '#5c5c78'); g.e(120, 109, 14, 1.5, '#ff7a3c', 0.8);
    // 반찬 그릇
    const bowl = (x, c, d) => { g.e(x, 111, 8, 3, '#fffaf0').e(x, 110, 6, 2, c); for (let i = 0; i < 6; i++) g.p(x - 4 + i * 1.6, 110, d); };
    bowl(68, '#d9483f', '#7a1c2c'); bowl(172, '#5aa06a', '#2f6f50'); bowl(188, '#a8683c', '#5c3a34'); bowl(54, '#f0c04a', '#c98a30');
    // 소주병과 잔
    for (const x of [148, 156]) { g.r(x, 96, 5, 15, '#5aa06a').r(x + 1, 90, 3, 7, '#5aa06a').r(x, 100, 5, 5, '#e8f4e8').r(x + 1, 98, 1, 12, '#8fd0a8'); g.o(INK); }
    for (const x of [64, 96, 170]) g.r(x, 105, 4, 6, '#e8f4ff').r(x, 105, 4, 1, '#ffffff');
  });
  // 주인공: 상추쌈을 든 채 슬픈 표정
  const dy = F(t * 1.0) & 1;
  put(f, spr('dinner-me', () => upper('sad')), 14, 52 + dy);
  put(f, spr('dinner-chair', () => new G(14, 70).r(0, 0, 14, 70, '#4a3438').r(0, 0, 3, 70, '#34242a').o(INK)), 4, 78);
  put(f, spr('dinner-arm', () => { const g = new G(40, 34); g.l(2, 3, 9, 22, SH, 5).l(9, 22, 30, 12, SH, 5).l(3, 4, 10, 22, SHV, 2); g.e(33, 11, 3.4, 3.2, SK); return g.o(INK); }), 44, 88 + dy);
  // 손 위의 상추쌈
  put(f, spr('dinner-wrap', () => { const g = new G(20, 14).e(10, 7, 9, 5.4, '#5aa06a').e(10, 6, 7.5, 3.6, '#8fd098').e(8, 6, 3, 2, '#d9684f').e(12, 6, 3, 2, '#fffaf0').r(4, 7, 12, 1, '#2f6f50'); return g.o(INK); }), 70, 92 + dy);
  // 땀방울
  { const u = (t * 0.8) % 1; put(f, spr('dinner-sweat', () => boxed(['.D.', 'DTD', 'DDD', '.D.'], { D: '#7fd4ff', T: '#ffffff' })), 56, 58 + R(u * 14)); }
  // 불판 연기
  for (let i = 0; i < 4; i++) { const u = (t * 0.35 + i / 4) % 1, x = 112 + i * 5 + Math.sin(u * 8 + i) * 4, y = 106 - u * 62; f.c.fillStyle = u < 0.5 ? '#e8e4f4' : '#9a98b8'; const s = u < 0.3 ? 3 : u < 0.7 ? 4 : 2; f.c.fillRect(R(x), R(y), s, s); }
  // 건너편 부장님: 건배를 외친다
  put(f, spr('dinner-boss', () => bossArt('talk', 0)), 160, 62);
  { const n = F(t * 3) & 1;
    put(f, spr('dinner-cheer' + n, () => { const g = new G(48, 26); g.r(2, 2, 44, 20, '#ffe03a').r(1, 4, 46, 16, '#ffe03a').r(8, 22, 5, 2, '#ffe03a').r(7, 23, 3, 2, '#ffe03a'); txt(g, '원샷!', 12, 6, '#3a2410'); g.r(2, 2, 44, 1, '#fff6a8'); return g.o(INK); }), 126, 30 + (n ? 0 : 1)); }
  // 부장님의 잔
  put(f, spr('dinner-glass', () => new G(7, 8).r(1, 0, 5, 6, '#e8f4ff').r(1, 0, 5, 1, '#ffffff').r(2, 6, 3, 2, '#c9cde6').o(INK)), 156, 100 - F(Math.abs(Math.sin(t * 3)) * 2));
}

/* ───────── 3막: 카페에서 노트북 야근 ───────── */
function cafe(f, e) {
  const t = e.t;
  still(f, e, 'end-cafe-bg', g => {
    g.r(0, 0, g.w, 140, '#2a2c3e').bands(0, 130, ['#262838', '#2c2e42', '#2a2c3e'], 0.5);
    // 큰 창: 밤의 고속도로
    g.r(120, 12, 112, 100, '#c9b8b4').r(123, 15, 106, 94, '#0c1030').bands(15, 109, ['#0c1030', '#151a42', '#202458'], 0.5);
    stars(g, 9, 24, 40, ['#7f88cc', '#c9cdf4']);
    g.r(123, 70, 106, 39, '#1c1838').r(123, 70, 106, 1, '#4c4a78');
    g.r(123, 86, 106, 1, '#5c5a88'); for (let x = 126; x < 228; x += 14) g.r(x, 94, 7, 1, '#d8d4f0');
    g.r(182, 40, 40, 22, '#2f7a50').r(184, 42, 36, 18, '#1f5a38'); txt(g, '서울', 192, 46, '#ffffff'); g.r(200, 62, 2, 8, '#6a7094');
    g.r(173, 15, 3, 94, '#c9b8b4').r(123, 60, 106, 3, '#c9b8b4');
    // 천장 조명
    for (const x of [30, 90, 160]) { g.r(x, 0, 1, 14, '#34304c'); g.e(x, 18, 8, 5, '#ffd878').r(x - 8, 17, 16, 1, '#ffb84e'); g.glow(x, 26, 32, '#ffd98a', 0.28, 0.9); }
    // 칠판 메뉴
    g.r(70, 22, 60, 46, '#3a3a2c').r(72, 24, 56, 42, '#1c2a24'); txt(g, '아메리카노', 75, 29, '#f4f0d8'); txt(g, '와이파이', 75, 43, '#f4f0d8'); txt(g, '야근', 75, 55, '#f4a0a0');
    // 24시 네온
    g.r(8, 14, 60, 15, '#1c1224').r(9, 15, 58, 13, '#2c1a34'); txt(g, '24시', 14, 17, '#ff6ab0'); g.glow(38, 22, 40, '#ff6ab0', 0.16, 0.6);
    // 바닥
    g.r(0, 140, g.w, 40, '#2e2430').r(0, 140, g.w, 2, '#4a3a48'); speck(g, 6, g.w, 144, 180, '#24202a', '#3c3040');
  });
  // 화분
  put(f, spr('cafe-plant', () => { const g = new G(24, 44); g.poly([[4, 30], [20, 30], [17, 44], [7, 44]], '#c26a4a').r(3, 28, 18, 3, '#e08a62'); for (const [x, y, r] of [[12, 16, 9], [6, 20, 6], [18, 20, 6], [12, 8, 6]]) g.e(x, y, r * 0.7, r, '#3f9a5c'); return g.o(INK); }), 100, 98);
  const dy = F(t * 1.0) & 1;
  put(f, spr('cafe-chair', () => new G(14, 66).r(0, 0, 14, 66, '#5c3a34').r(0, 0, 3, 66, '#3e2826').o(INK)), 4, 82);
  put(f, spr('cafe-me', () => upper('sad')), 18, 56 + dy);
  // 탁자
  still(f, e, 'end-cafe-table', g => {
    g.r(0, 126, g.w, 8, '#b8682c').r(0, 126, g.w, 2, '#e0a05a').r(0, 134, g.w, 2, '#6f3a2c').r(110, 136, 10, 44, '#5c3a34').r(60, 172, 110, 8, '#5c3a34');
  });
  // 노트북(옆모습): 화면은 왼쪽을 본다
  put(f, spr('cafe-laptop', () => {
    const g = new G(60, 56), out = new G(60, 56);
    g.poly([[4, 50], [56, 50], [58, 54], [2, 54]], '#8d95ae');
    g.poly([[10, 6], [24, 4], [30, 50], [16, 50]], '#3a3d5c').poly([[13, 9], [22, 8], [26, 46], [18, 46]], '#bfe4ff');
    for (let i = 0; i < 8; i++) g.r(15 + i * 0.8, 12 + i * 4, 6 - i % 3, 1, i % 3 ? '#6ae0a0' : '#ffd878');
    g.r(34, 46, 20, 4, '#5c6288'); g.r(32, 49, 24, 1, '#c9cde6');
    return out.b(g.o(INK), 0, 0, true);
  }), 88, 78);
  put(f, spr('cafe-lglow', () => new G(60, 60).glow(30, 30, 28, '#bfe4ff', 0.18, 0.9)), 100, 86);
  // 커피와 케이크
  put(f, spr('cafe-cup', () => boxed(['.wwwwwwww..', '.wwwwwwwwww', '.wwwwwwwwwv', '.wwwwwwww.v', '.vwwwwwww.v', '.vvwwwwwwvv', '..vvvvvvv..'], { w: '#fffaf0', v: '#c9cde6' })), 150, 114);
  put(f, spr('cafe-cake', () => { const g = new G(26, 14); g.e(13, 11, 13, 3, '#fffaf0').poly([[3, 10], [22, 10], [18, 3], [6, 3]], '#fff0c8').r(6, 3, 12, 2, '#d9483f').r(10, 1, 3, 3, '#d9483f').p(11, 0, '#3f9a5c'); return g.o(INK); }), 180, 114);
  put(f, spr('cafe-ph', () => boxed(['kkkkkkkkkkk', 'kyyyyyyyyRR', 'kyddyddyyRR', 'kyyyyyyyyyk', 'kkkkkkkkkkk'], { k: '#4a4668', y: '#ffe03a', d: '#4a3410', R: '#ff3b3b' })), 206 + (F(t * 14) & 1 && F(t) % 3 !== 2 ? 1 : 0), 120);
  put(f, armSprite(F(t * 7) % 2 ? 3 : 0), 56, 100 + dy);
  put(f, armSprite(F(t * 7 + 1) % 2 ? 0 : 3), 52, 102 + dy);
  steam(f, t, 154, 112, 3);
  // 지나가는 헤드라이트
  { const c = f.c; for (let i = 0; i < 4; i++) { const u = (t * 0.28 + i * 0.27) % 1, x = 126 + u * 100; c.fillStyle = i & 1 ? '#fff6c4' : '#ff6a6a'; c.fillRect(F(x), 80 + (i % 2) * 6, 3, 1); c.fillRect(F(x) - 3, 80 + (i % 2) * 6, 2, 1); } }
}

/* ───────── 4막: 집 문 앞에서 걸려 온 전화 ───────── */
function doorstep(f, e) {
  const t = e.t;
  still(f, e, 'end-door-bg', g => {
    g.bands(0, 150, ['#0e1230', '#151a42', '#22285c', '#33336e'], 0.45); stars(g, 31, 30, 40, ['#7f88cc', '#c9cdf4', '#5d66a8']);
    g.e(34, 22, 7, 7, '#fff3c4').e(38, 20, 6, 6, '#151a42');
    // 집 벽
    g.r(90, 40, 150, 120, '#8a4e50'); for (let y = 42; y < 156; y += 4) for (let x = 90; x < 240; x += 8) { const o = y & 4 ? 4 : 0, k = (x * 5 + y * 3) % 11; g.r(x + o, y, 7, 3, k < 3 ? '#a8545c' : k < 7 ? '#9a585a' : '#914f54'); }
    g.poly([[84, 40], [112, 14], [240, 14], [240, 40]], '#4a5a8c'); for (let y = 14; y < 40; y += 5) g.r(84, y, 156, 1, '#34406c'); g.r(84, 39, 156, 3, '#e3d3c9');
    // 창문(불 켜짐)
    g.r(104, 62, 40, 34, '#e3d3c9').r(107, 65, 34, 28, '#ffd878').r(107, 65, 34, 3, '#ffb84e').r(123, 65, 2, 28, '#e3d3c9').r(107, 78, 34, 1, '#e3d3c9').r(100, 96, 48, 3, '#c9b4ae');
    // 현관문과 문패
    g.r(168, 66, 46, 90, '#e3d3c9').r(171, 69, 40, 87, '#2f7a80').r(171, 69, 40, 3, '#1f5560').r(176, 76, 14, 30, '#3f979a').r(194, 76, 14, 30, '#3f979a').r(176, 112, 14, 36, '#3f979a').r(194, 112, 14, 36, '#3f979a').r(200, 108, 5, 4, '#ffe27a');
    g.r(172, 50, 38, 14, '#fff3da').r(172, 50, 38, 1, '#ffffff').r(172, 63, 38, 1, '#b89a80'); txt(g, '우리집', 180, 52, '#7c3f34');
    // 현관등 불빛
    g.glow(191, 40, 60, '#ffe9a0', 0.4, 0.9); g.r(186, 40, 10, 6, '#fff6cc').r(184, 38, 14, 3, '#4a4262');
    // 바닥과 계단
    g.r(0, 154, g.w, 26, '#3a3a5c').r(0, 154, g.w, 2, '#6c6690'); speck(g, 5, g.w * 2, 158, 180, '#2e2e4c', '#4c4c72');
    g.r(150, 150, 80, 8, '#c9c0cc').r(150, 150, 80, 2, '#e8e0ee').r(150, 158, 80, 2, '#7c748c'); g.r(130, 156, 100, 8, '#a89eb0').r(130, 156, 100, 2, '#c9c0cc');
    // 현관 앞 화분과 우편함
    for (const a of [100, 224]) { g.poly([[a, 148], [a + 14, 148], [a + 12, 160], [a + 2, 160]], '#c26a4a').r(a - 1, 146, 16, 3, '#e08a62'); g.e(a + 7, 138, 8, 10, '#3f9a5c').e(a + 4, 141, 4, 5, '#5c8c5a'); }
    g.r(80, 124, 16, 20, '#d9483f').r(80, 124, 16, 3, '#ff8a7a').r(86, 144, 4, 16, '#6a6a8a');
  });
  put(f, spr('door-bag', CASE), 52, 134);
  // 계단에 걸터앉은 주인공: 무릎 위에 노트북, 귀에는 전화
  const dy = F(t * 1.1) & 1;
  put(f, spr('door-me', () => {
    const g = new G(90, 96);
    L_(g, 90, 96, t => { t.poly([[18, 60], [60, 58], [88, 62], [88, 76], [60, 78], [20, 80]], PANT).poly([[60, 76], [86, 72], [90, 96], [66, 96]], PANTS).poly([[60, 58], [88, 62], [88, 66], [60, 64]], PANTS).r(70, 90, 22, 6, '#a9623a').r(70, 94, 22, 2, '#6f3a2c'); });
    g.b(upper('sad'), 4, 8);
    L_(g, 90, 96, t => t.poly([[26, 52], [56, 56], [52, 70], [28, 66]], SH)); // 접힌 팔뚝
    return g;
  }), 56, 76 + dy);
  // 무릎 위 노트북
  put(f, spr('door-laptop', () => {
    const g = new G(44, 38);
    g.poly([[0, 30], [38, 30], [42, 34], [2, 34]], '#8d95ae');
    g.poly([[24, 4], [38, 2], [42, 30], [30, 30]], '#3a3d5c').poly([[26, 7], [36, 6], [38, 27], [30, 27]], '#bfe4ff');
    for (let i = 0; i < 5; i++) g.r(28 + i * 0.5, 9 + i * 4, 6 - i % 3, 1, i % 2 ? '#6ae0a0' : '#ffd878');
    return g.o(INK);
  }), 98, 112 + dy);
  put(f, spr('door-lglow', () => new G(60, 50).glow(24, 24, 22, '#bfe4ff', 0.2, 0.8)), 98, 108);
  // 귀에 댄 전화
  put(f, spr('door-ph', () => boxed(['kkkk', 'kyyk', 'kyyk', 'kyyk', 'kyyk', 'kyyk', 'kkkk'], { k: '#4a4668', y: '#ffe03a' })), 80 + (F(t * 12) & 1), 54 + dy);
  put(f, armSprite(F(t * 7) % 2 ? 2 : 0), 82, 124 + dy);
  shot(f, e, { kind: 'talk', x: 190, y: 120, age: 0.1 + (F(t * 2) & 1) * 0.1, n: 0 });
  steam(f, t, 190, 84, 0);
}

/* ───────── 트루엔딩: 잠옷 차림으로 숙면 ───────── */
function sleep(f, e) {
  const t = e.t;
  still(f, e, 'end-sleep-bg', g => {
    g.r(0, 0, g.w, 140, '#3b3470').bands(0, 130, ['#2c2860', '#3b3470', '#4c4486'], 0.5);
    // 달이 걸린 창
    g.r(124, 14, 90, 78, '#e8dccc').r(127, 17, 84, 72, '#10143a').bands(17, 89, ['#10143a', '#1b2150', '#2a2f68'], 0.45); stars(g, 12, 34, 50, ['#9fa8e8', '#fff6c4', '#7f88cc']);
    g.e(190, 40, 16, 16, '#fff3c4').e(197, 36, 14, 14, '#1b2150'); g.glow(190, 40, 40, '#fff3c4', 0.12);
    g.r(167, 17, 3, 72, '#e8dccc').r(127, 50, 84, 3, '#e8dccc').r(120, 90, 98, 4, '#c9b4ae');
    // 커튼
    g.poly([[118, 12], [140, 12], [134, 96], [116, 96]], '#d9708a').poly([[220, 12], [200, 12], [206, 96], [222, 96]], '#d9708a');
    for (let x = 120; x < 136; x += 4) g.r(x, 14, 1, 80, '#b8506a'); for (let x = 202; x < 220; x += 4) g.r(x, 14, 1, 80, '#b8506a');
    // 벽 장식: 퇴근 시계와 액자
    g.r(14, 22, 50, 38, '#e8dccc').r(17, 25, 44, 32, '#8fd0c4'); txt(g, '퇴근', 25, 32, '#ffffff'); g.r(20, 46, 38, 2, '#fff3c4');
    g.r(70, 40, 24, 30, '#e8dccc').r(72, 42, 20, 26, '#f4c8a0').e(82, 52, 5, 5, '#ffd0a0').poly([[72, 68], [92, 68], [92, 60], [82, 56], [72, 62]], '#5aa06a');
    // 바닥
    g.r(0, 146, g.w, 34, '#4a3a5c').r(0, 146, g.w, 2, '#6a5a80'); speck(g, 14, g.w, 150, 180, '#3c2e4c', '#5a4a70');
    g.r(6, 150, 70, 22, '#c9567a').r(6, 150, 70, 2, '#e07a98'); // 러그
    // 침대 프레임
    g.r(70, 110, 160, 38, '#7a4a32').r(70, 110, 160, 2, '#a8683c').r(66, 84, 10, 70, '#5c3a34').r(66, 84, 10, 3, '#a8683c').r(224, 98, 8, 56, '#5c3a34');
  });
  // 협탁과 전등
  put(f, spr('sleep-stand', () => { const g = new G(34, 56); g.r(2, 24, 30, 32, '#7a4a32').r(2, 24, 30, 3, '#a8683c').r(6, 34, 22, 14, '#5c3a34').r(15, 40, 4, 2, '#d9a05a'); g.r(16, 14, 2, 10, '#8d95ae').poly([[6, 4], [28, 4], [24, 14], [10, 14]], '#ffd878').r(6, 3, 22, 2, '#fff6cc'); g.r(7, 20, 7, 4, '#fffaf0'); return g.o(INK); }), 232 - 34 + 0, 70);
  put(f, spr('sleep-glow', () => new G(120, 90).glow(60, 40, 50, '#ffe0a0', 0.34, 0.8)), 150, 50);
  // 매트리스와 베개
  put(f, spr('sleep-mattress', () => { const g = new G(152, 26); g.r(0, 6, 152, 20, '#fffaf0').r(0, 6, 152, 3, '#ffffff').r(0, 22, 152, 4, '#c9cde6'); return g.o(INK); }), 76, 100);
  put(f, spr('sleep-pillow', () => { const g = new G(56, 22); g.e(28, 11, 27, 10, '#fffaf0').e(28, 9, 22, 6, '#ffffff').r(2, 16, 52, 3, '#c9cde6'); return g.o(INK); }), 78, 86);
  // 누운 주인공: 얼굴이 천장을 본다
  const br = F(t * 0.9) & 1;
  put(f, spr('sleep-head', () => rotCCW(bigHead('sleep')).o(INK)), 82, 56 + br);
  // 이불: 줄무늬 잠옷 위로 끌어올렸다
  put(f, spr('sleep-blanket', () => {
    const g = new G(124, 46);
    L_(g, 124, 46, t => {
      t.poly([[0, 14], [10, 6], [34, 4], [52, 8], [68, 4], [94, 8], [116, 14], [124, 26], [124, 46], [0, 46]], '#6a78d0')
        .poly([[0, 14], [10, 6], [12, 10], [3, 20], [3, 46], [0, 46]], '#8a96e0');
      for (let x = 6; x < 124; x += 12) t.rd(x, 8, 5, 38, '#4a56a8', 0.5);
      for (let y = 18; y < 46; y += 12) t.r(0, y, 124, 2, '#a4aef0');
    });
    L_(g, 124, 46, t => t.poly([[0, 12], [10, 5], [13, 13], [3, 22]], SH).r(3, 12, 8, 2, '#ef3f46'));
    return g;
  }), 106, 84 + br);
  // 이불 밖으로 나온 발과 슬리퍼
  put(f, spr('sleep-feet', () => { const g = new G(28, 14); g.r(0, 3, 18, 8, SK).r(0, 8, 18, 3, SKS).r(14, 0, 12, 4, '#ef3f46'); return g.o(INK); }), 214, 106);
  // 고양이가 이불 위에서 동그랗게 잔다
  put(f, spr('sleep-cat', () => { const g = new G(34, 20); g.e(16, 13, 15, 6.4, '#ffa64a').e(8, 11, 7, 6, '#ffa64a').poly([[4, 7], [5, 2], [9, 6]], '#ffa64a').poly([[10, 6], [13, 2], [14, 7]], '#ffa64a').r(5, 11, 3, 1, INK).r(10, 11, 3, 1, INK).r(25, 8, 7, 4, '#d66a28').r(24, 12, 3, 5, '#fff3dc'); for (let i = 0; i < 4; i++) g.r(14 + i * 4, 9, 2, 8, '#d66a28'); return g.o(INK); }), 130, 76 + br);
  // 코 고는 숨과 ZZZ
  for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1, sz = 1 + i; put(f, spr('sleep-z' + i, () => boxed(['kkkkk', '...k.', '..k..', '.k...', 'kkkkk'], { k: '#dfe8ff' }).o('#6a78d0')), 100 + u * 30 + i * 6, 70 - u * 40 - i * 4 + Math.sin(u * 7) * 2); void sz; }
  // 방 한쪽: 던져 둔 서류가방과 걸어 둔 넥타이
  put(f, spr('sleep-bag', CASE), 14, 128);
  put(f, spr('sleep-tie', () => boxed(['RRR', 'RyR', '.R.', 'RyR', 'RRR', 'RyR', '.R.', '.q.'], { R: '#ef3f46', y: '#ffe27a', q: '#b3243c' })), 82, 36);
  // 협탁 위 시계: 새벽 2시
  { const c = f.c; c.fillStyle = '#ff6a6a'; c.fillRect(211, 88, 1, 1); }
  // 별빛이 깜박인다
  { const c = f.c; for (let i = 0; i < 5; i++) if ((F(t * 2 + i * 1.7) % 3) === 0) { c.fillStyle = '#ffffff'; c.fillRect(132 + i * 14, 24 + (i * 11) % 30, 1, 1); } }
}

/* ───────── 진입점 ───────── */
const SCENES = { 'sad-1': office, 'sad-2': dinner, 'sad-3': cafe, 'sad-4': doorstep, true: sleep };

export function drawEnding(c, e, kind) {
  const f = open(e);
  (SCENES[kind] || office)(f, e);
  flush(c, e, f);
}
