import { drawEnding } from "@/lib/game/art/endings";
import {
  WEAPON,
  drawBoss as drawBossSprite,
  drawBossBar,
  drawImpact,
  drawShot as drawBossShot,
  drawThrown,
  drawWeapon,
} from "@/lib/game/art/bosses";
import { art, label, on, put } from "@/lib/game/art/pixel-art";
import { BOSS_HP, DEFEAT, HIGH_ITEM, LOW_ITEM, THROW, type BossFight } from "@/lib/game/boss";
import {
  ACTS,
  GROUND,
  MAX_HP,
  OBSTACLE_SIZE,
  PLAYER_H,
  VIEW_H,
  VIEW_MAX_W,
  VIEW_MIN_W,
  type ItemKind,
} from "@/lib/game/config";
import type { Engine, EndingId } from "@/lib/game/engine";

/** 화면 크기에서 장면의 가로 폭(논리 단위)을 정한다. 세로를 VIEW_H로 고정하고 비율에 맞춘다. */
export function viewWidthFor(cssW: number, cssH: number) {
  if (!cssW || !cssH) return VIEW_MIN_W;
  return Math.round(Math.min(VIEW_MAX_W, Math.max(VIEW_MIN_W, (VIEW_H * cssW) / cssH)));
}

/** 컨테이너 안에서 장면이 차지할 css 크기. 비율이 맞지 않으면 남는 쪽에 여백이 생긴다. */
export function fitStage(cssW: number, cssH: number) {
  const viewW = viewWidthFor(cssW, cssH);
  const scale = Math.min(cssW / viewW, cssH / VIEW_H);
  return { viewW, width: Math.floor(viewW * scale), height: Math.floor(VIEW_H * scale) };
}

type Ctx = CanvasRenderingContext2D;
type Cache = Map<string, HTMLCanvasElement & { logicalW?: number; logicalH?: number }>;

/** 그림 모듈이 기대하는 환경 객체. 한 프레임 동안 같은 객체를 넘겨야 도트 화면을 공유한다. */
interface ArtEnv {
  W: number;
  H: number;
  groundY: number;
  scroll: number;
  t: number;
  act: string;
  actLabel: string;
  playerX: number;
  cache: (key: string, w: number, h: number, draw: (x: Ctx, w: number, h: number) => void) => HTMLCanvasElement;
}

export class Renderer {
  private caches: Cache = new Map();
  private k = 1;
  private viewW = VIEW_MIN_W;
  private ctx: Ctx;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas 2d 컨텍스트를 만들 수 없습니다");
    this.ctx = ctx;
  }

  /** 캔버스 픽셀 크기를 css 크기와 기기 픽셀 비율에 맞춘다. */
  resize(viewW: number, cssW: number, cssH: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(cssW * dpr));
    const ch = Math.max(1, Math.round(cssH * dpr));
    if (cw === this.canvas.width && ch === this.canvas.height && viewW === this.viewW) return;
    this.canvas.width = cw;
    this.canvas.height = ch;
    this.viewW = viewW;
    this.k = ch / VIEW_H;
    this.caches.clear();
  }

  /** 엔딩 그림 한 장 */
  drawEnding(ending: EndingId, t: number) {
    const c = this.ctx;
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, this.viewW, VIEW_H);
    const e = this.env({ t, act: 0, scroll: 0 });
    c.save();
    drawEnding(c, e, ending);
    c.restore();
  }

  private env(over: {
    t: number;
    act: number;
    scroll: number;
    playerX?: number;
  }): ArtEnv {
    const def = ACTS[over.act];
    return {
      W: this.viewW,
      H: VIEW_H,
      groundY: GROUND,
      actLabel: def.label,
      playerX: 0,
      ...over,
      act: def.id,
      cache: (key, w, h, draw) => {
        const id = `${key}|${w}|${h}`;
        let c = this.caches.get(id);
        if (!c) {
          c = document.createElement("canvas");
          c.width = Math.max(1, Math.ceil(w * this.k));
          c.height = Math.max(1, Math.ceil(h * this.k));
          c.logicalW = w;
          c.logicalH = h;
          const x = c.getContext("2d")!;
          x.scale(this.k, this.k);
          draw(x, w, h);
          this.caches.set(id, c);
        }
        return c;
      },
    };
  }

  /** 지금 엔진 상태를 한 장 그린다. alpha는 앞 시뮬레이션 단계와 섞는 비율이다. */
  draw(g: Engine, alpha: number, opts: { idle?: boolean; time?: number } = {}) {
    const c = this.ctx;
    const dist = g.prevDist + (g.dist - g.prevDist) * alpha;
    const y = g.prevY + (g.y - g.prevY) * alpha;
    const px = g.playerX;
    const clock = opts.time ?? g.t;
    const scroll = g.prevScroll + (g.scroll - g.prevScroll) * alpha;
    const e = this.env({ t: clock, act: g.act, scroll, playerX: px });
    const a = art as Record<string, (...args: unknown[]) => void>;
    const call = (fn: string, ...args: unknown[]) => {
      c.save();
      a[fn](c, e, ...args);
      c.restore();
    };

    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, this.viewW, VIEW_H);

    // 화면 가운데가 아니라 주인공의 발이 dist에 오도록 옮긴다(world x = 화면 x - px + dist)
    const sx = (x: number) => x - dist + px;

    call("drawBackground", ACTS[g.act].id);
    call("drawForeground", ACTS[g.act].id);

    const hs = g.level.hazards;
    for (const h of hs) {
      const x = sx(h.x);
      if (x > this.viewW + 40 || x + h.w < -80) continue;
      if (h.type === "gap") call("drawGap", { x, w: h.w, wide: h.wide });
    }
    for (const h of hs) {
      if (h.type !== "obstacle") continue;
      const x = sx(h.x + h.w / 2);
      if (x > this.viewW + 80 || x < -80) continue;
      const [w, hh] = OBSTACLE_SIZE[h.kind!];
      call("drawObstacle", { kind: h.kind, x, y: GROUND, w, h: hh });
    }
    this.drawPickups(g, call, sx);

    if (g.battle) this.drawBattleBack(g, e, c);
    if (g.riding) {
      call("drawRide", { kind: g.effect!.kind, x: this.viewW * 0.46, y: GROUND });
    } else {
      this.drawPlayer(g, e, call, y, alpha, opts.idle);
    }
    if (g.battle) this.drawBattleFront(g, e, c, px);
    this.drawBonus(g, e, c, px);

    // 장면은 마지막 drawHud 호출에서 한꺼번에 화면으로 옮겨지므로, 시작 화면에서도 호출은 하고 HUD만 숨긴다.
    call("drawHud", {
      hidden: opts.idle,
      score: g.score,
      coins: g.coins,
      hp: g.hp,
      maxHp: MAX_HP,
      progress: g.progress,
      label: ACTS[g.act].label,
      boss: !!g.battle,
    });
  }

  private drawPickups(
    g: Engine,
    call: (fn: string, ...args: unknown[]) => void,
    sx: (x: number) => number
  ) {
    const lo = g.dist - 120;
    const hi = g.dist + this.viewW + 80;
    const coins = g.level.coins;
    // 정렬된 배열이라 앞쪽은 이진 탐색으로 건너뛴다.
    let a = 0;
    let b = coins.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (coins[m].x < lo) a = m + 1;
      else b = m;
    }
    for (let i = a; i < coins.length && coins[i].x < hi; i++) {
      if (g.isCoinTaken(i)) continue;
      call("drawItem", { kind: "coin", x: sx(coins[i].x), y: GROUND - coins[i].y, size: 20 });
    }
    g.level.items.forEach((it, i) => {
      if (g.isItemTaken(i) || it.x < lo || it.x > hi) return;
      call("drawItem", { kind: it.kind as ItemKind, x: sx(it.x), y: GROUND - 86, size: 34 });
    });
  }

  private drawPlayer(
    g: Engine,
    e: ArtEnv,
    call: (fn: string, ...args: unknown[]) => void,
    y: number,
    alpha: number,
    idle = false
  ) {
    const px = g.playerX;
    if (idle) {
      call("drawPlayer", { x: px, y: GROUND, h: PLAYER_H, pose: "idle", phase: 0, boost: false });
      return;
    }
    if (g.phase === "dying") {
      call("drawPlayer", { x: px, y: GROUND, h: PLAYER_H, pose: "down", phase: 0, boost: false });
      return;
    }
    if (g.phase === "arrived") {
      call("drawPlayer", { x: px, y: GROUND, h: PLAYER_H, pose: "happy", phase: 0, boost: false });
      return;
    }
    // 구멍 위에서는 바닥 그림자를 그리지 않는다
    const overGap = g.level.hazards.some(
      (h) => h.type === "gap" && g.dist > h.x + 6 && g.dist < h.x + h.w - 6
    );
    if (overGap && y <= 0) e.groundY = 900;

    const hurtShown = g.falling || g.bouncing || g.hurt > 0.65;
    const pose = hurtShown ? "hurt" : y > 0 ? "jump" : "run";
    // 다친 뒤에는 주인공만 깜박인다. 화면 전체를 번쩍이거나 흔들지 않는다.
    const blinkOff = g.hurt > 0 && !g.falling && Math.floor(g.t * 14) % 2 === 1 && g.hurt <= 0.65;
    if (g.t - g.puffAt < 0.35) {
      const age = (g.t - g.puffAt) / 0.35;
      call("drawPuff", {
        x: g.puffDist - (g.prevDist + (g.dist - g.prevDist) * alpha) + g.playerX,
        y: GROUND - g.puffY,
        age,
      });
    }
    if (!blinkOff) {
      call("drawPlayer", {
        x: px,
        y: GROUND - y,
        h: PLAYER_H,
        pose,
        phase: (g.dist / 58) % 1,
        boost: g.effect?.kind === "tonic",
      });
    }
    e.groundY = GROUND;
  }

  /** 보스의 위치(도트 격자 좌표). 등장할 때 미끄러져 들어오고 쓰러질 때 돌며 떨어진다. */
  private bossPos(b: BossFight) {
    let x = (this.viewW - 80) / 2;
    let y = 63;
    let spin = 0;
    if (b.stage === "intro") x += Math.pow(1 - Math.min(1, b.stageTime / 0.7), 2) * 90;
    if (b.stage === "defeat") {
      const u = b.stageTime / DEFEAT;
      y += -40 * u + 190 * u * u;
      x += 26 * u;
      spin = u * 1.5;
    }
    return { x, y, spin };
  }

  /** 주인공 뒤에 그리는 것: 보스, 보스전 아이템, 보스의 공격. 도트 격자 좌표는 논리 좌표의 절반이다. */
  private drawBattleBack(g: Engine, e: ArtEnv, c: Ctx) {
    const b = g.battle!;
    const D = this.dots(c, e);
    const a = art as Record<string, (...args: unknown[]) => void>;
    const pos = this.bossPos(b);
    const clock = g.t;
    D((q) => drawBossSprite(q, { kind: b.def.kind, mood: b.mood, t: clock, x: pos.x, y: pos.y, spin: pos.spin }));
    if (b.item) {
      const item = b.item;
      D((q) =>
        drawWeapon(q, {
          kind: WEAPON[b.def.kind],
          x: g.bossX(item) / 2,
          y: (GROUND - (item.high ? HIGH_ITEM : LOW_ITEM)) / 2,
          t: clock,
        })
      );
    }
    for (const s of b.shots) {
      if (s.hit) continue;
      const x = g.bossX(s);
      if (x < -40) continue;
      const age = b.fight - s.born;
      const u = Math.min(1, age * 1.2);
      const h = 150 + ((s.high ? 108 : 30) - 150) * (u * u * (3 - 2 * u));
      if (b.def.shot === "call" || b.def.shot === "talk") {
        a.drawShot(c, e, { kind: b.def.shot, x, y: GROUND - h, age, n: s.n });
      } else {
        D((q) => drawBossShot(q, { kind: b.def.shot, x: x / 2, y: (GROUND - h) / 2, age }));
      }
    }
  }

  /** 주인공 앞에 그리는 것: 날아가는 아이템, 맞는 순간, 보스 이름과 체력 */
  private drawBattleFront(g: Engine, e: ArtEnv, c: Ctx, px: number) {
    const b = g.battle!;
    const D = this.dots(c, e);
    const clock = g.t;
    const pos = this.bossPos(b);
    const th = b.thrown;
    if (th) {
      const u = Math.min(1, (b.fight - th.at) / THROW);
      const x0 = px / 2;
      const y0 = (GROUND - th.y) / 2;
      const x = x0 + (pos.x - x0) * u;
      const y = y0 + (pos.y - y0) * u - Math.sin(u * 3.14) * 22;
      D((q) => drawThrown(q, { kind: WEAPON[b.def.kind], x, y, vx: 1, vy: -0.4 + u * 0.8, t: clock }));
    }
    if (b.time - b.impactAt < 0.4 && b.impactAt > 0) {
      D((q) => drawImpact(q, { x: pos.x - 4, y: pos.y - 6, age: b.time - b.impactAt }));
    }
    if (b.stage === "defeat") {
      for (let i = 0; i < 4; i++) {
        const age = b.stageTime - 0.2 - i * 0.22;
        if (age > 0 && age < 0.4) {
          D((q) => drawImpact(q, { x: pos.x + [-16, 14, -4, 18][i], y: pos.y + [8, -12, -20, 10][i], age }));
        }
      }
    }
    D((q) =>
      drawBossBar(q, {
        kind: b.def.kind,
        hp: b.bossHp,
        max: BOSS_HP,
        flash: b.bossHurt > 0.45 && Math.floor(clock * 16) % 2 === 1,
      })
    );
  }

  /** 보스를 쓰러뜨려 받은 보너스. 다음 막을 달리는 동안에도 잠깐 남는다. */
  private drawBonus(g: Engine, e: ArtEnv, c: Ctx, px: number) {
    const p = g.popup;
    if (!p || g.t - p.at > 2.8) return;
    const D = this.dots(c, e);
    p.items.forEach(([name, value], i) => {
      const u = g.t - p.at - 0.35 - i * 0.25;
      if (u > 0 && u < 2) {
        D((q) => {
          const cv = label(`${name} +${value}`, i ? "#8fe8ff" : "#ffe27a", "#1b1730");
          put(q, cv, px / 2 + 14, GROUND / 2 - 46 - i * 14 - Math.min(6, u * 18));
        });
      }
    });
  }

  /** 도트 격자 한 장에 그리는 함수를 부른다. 같은 프레임 안에서는 같은 격자를 공유한다. */
  private dots(c: Ctx, e: ArtEnv) {
    return (fn: (f: any) => void) => on(c, e, fn); // eslint-disable-line @typescript-eslint/no-explicit-any
  }
}

/** 엔딩 그림 하나를 캔버스에 그린다. 결과 화면에서 프레임마다 부른다. */
export class EndingRenderer {
  private inner: Renderer;
  private t0 = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private ending: EndingId
  ) {
    this.inner = new Renderer(canvas);
  }

  resize(viewW: number, cssW: number, cssH: number) {
    this.inner.resize(viewW, cssW, cssH);
  }

  draw(now: number) {
    if (!this.t0) this.t0 = now;
    this.inner.drawEnding(this.ending, (now - this.t0) / 1000);
  }
}
