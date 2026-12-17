import {
  BOSSES,
  BossFight,
  HIGH_ITEM_HINT,
  type BossEvent,
} from "@/lib/game/boss";
import {
  ACTS,
  ARRIVAL_BONUS,
  ARRIVAL_HOLD,
  COIN_VALUE,
  DEATH_HOLD,
  DISTANCE_PER_POINT,
  GRACE_TIME,
  GRAVITY,
  HP_BONUS,
  HURT_TIME,
  JUMP1,
  JUMP2,
  MAX_HP,
  PIT_TOLERANCE,
  PLAYER_H,
  RIDE,
  START_CLEAR_SECONDS,
  STEP,
  TONIC,
  TOTAL_DISTANCE,
  VIEW_MIN_W,
  actEnd,
  actLength,
  actSpeed,
  actStart,
  playerScreenX,
  type ItemKind,
} from "@/lib/game/config";
import { buildLevel, type Hazard, type Level } from "@/lib/game/level";

export type Phase = "running" | "dying" | "arrived" | "ended";
export type DamageCause = "gap" | "obstacle" | "shot";
export type EndingId = "sad-1" | "sad-2" | "sad-3" | "sad-4" | "true";

export interface RunResult {
  ending: EndingId;
  arrived: boolean;
  /** 쓰러진 막(0부터). 도착했으면 마지막 막. */
  act: number;
  score: number;
  coins: number;
  hp: number;
  /** 집까지 온 정도(0~1) */
  progress: number;
}

export type GameEvent =
  | { type: "act"; act: number }
  | { type: "heal"; hp: number }
  | { type: "damage"; hp: number; cause: DamageCause }
  | { type: "item"; kind: ItemKind }
  | { type: "boss"; event: "intro" | "catch" | "miss" | "impact" | "defeat" }
  | { type: "ended"; result: RunResult };

export interface Effect {
  kind: ItemKind;
  left: number;
}

/** 걸린 시간 동안 보이는 안내 */
const HINT_START = "눌러서 점프, 한 번 더 누르면 더블 점프";
const HINT_SECONDS = 2.8;
const BANNER_SECONDS = 2;
/** 보스의 피하는 법 안내가 공격이 시작된 뒤에도 남아 있는 시간 */
const BOSS_HINT_SECONDS = 1.6;

/** 장애물과 겹친다고 보는 폭(주인공 반폭)과 높이의 여유 */
const PLAYER_HALF = 6;
const OBSTACLE_SLACK = 6;
const COIN_REACH = 22;
const ITEM_REACH = 28;
const ITEM_HEIGHT = 86;

export interface EngineOptions {
  seed?: number;
  viewW?: number;
  /** 정해진 길을 쓰고 싶을 때(테스트). 없으면 씨앗으로 만든다. */
  level?: Level;
}

export class Engine {
  readonly level: Level;
  viewW: number;

  phase: Phase = "running";
  /** 시뮬레이션이 진행된 시간(초) */
  t = 0;
  dist = 0;
  prevDist = 0;
  y = 0;
  prevY = 0;
  vy = 0;
  jumps = 0;
  hp = MAX_HP;
  coins = 0;
  act = 0;
  hurt = 0;
  grace = 0;
  effect: Effect | null = null;
  /** 구멍에 빠지는 중이면 그 구멍 */
  falling: Hazard | null = null;
  bouncing = false;
  /** 막 끝에서 나온 보스와 싸우는 중이면 그 싸움 */
  battle: BossFight | null = null;
  /** 지금까지 받은 보스 보너스 */
  bonus = 0;
  /** 방금 쓰러뜨린 보스에게서 받은 보너스(화면에 잠깐 보인다) */
  popup: { items: [string, number][]; at: number } | null = null;
  arrived = false;
  /** 달린 거리와 같지만 보스전 동안에도 배경이 흐르도록 계속 늘어난다. */
  scroll = 0;
  prevScroll = 0;
  /** 막이 바뀐 뒤 지난 시간. 막 이름을 잠깐 보여 주는 데 쓴다. */
  actTime = 0;
  /** 최근 공중 점프의 시각. 먼지 효과를 그린다. */
  puffAt = -99;
  puffDist = 0;
  puffY = 0;
  result: RunResult | null = null;
  events: GameEvent[] = [];

  private acc = 0;
  private holdLeft = 0;
  private hazardIdx = 0;
  private coinIdx = 0;
  private itemIdx = 0;
  private coinTaken: boolean[];
  private itemTaken: boolean[];
  private obstacleHit = new Set<Hazard>();

  constructor({ seed = Date.now(), viewW = 640, level }: EngineOptions = {}) {
    this.level = level ?? buildLevel(seed);
    this.viewW = Math.max(VIEW_MIN_W, viewW);
    this.coinTaken = this.level.coins.map(() => false);
    this.itemTaken = this.level.items.map(() => false);
    this.events.push({ type: "act", act: 0 });
  }

  /* ───────── 입력 ───────── */

  jump() {
    if (this.phase !== "running" || this.riding || this.falling) return;
    if (this.y <= 0 && this.vy <= 0) {
      this.vy = JUMP1;
      this.jumps = 1;
    } else if (this.jumps < 2) {
      this.vy = JUMP2;
      this.jumps = 2;
      this.puffAt = this.t;
      this.puffDist = this.dist;
      this.puffY = this.y;
    }
  }

  setViewWidth(w: number) {
    this.viewW = Math.max(VIEW_MIN_W, w);
  }

  /* ───────── 파생 값 ───────── */

  get riding() {
    return this.effect?.kind === "bus";
  }

  get invulnerable() {
    return this.hurt > 0 || this.grace > 0 || this.effect !== null || this.bouncing;
  }

  get speed() {
    const mult = !this.effect
      ? 1
      : this.effect.kind === "tonic"
        ? TONIC.multiplier
        : RIDE.multiplier;
    return actSpeed(this.act) * mult;
  }

  get playerX() {
    return playerScreenX(this.viewW);
  }

  /**
   * 집까지 온 정도(0~1). 막의 보스 앞에서는 그 막의 97%까지만 차고, 보스를 쓰러뜨려야 다음 막으로 넘어간다.
   * 보스전 동안에는 달린 거리가 늘지 않으므로 이 값도 늘지 않는다.
   */
  get progress() {
    if (this.arrived) return 1;
    const start = actStart(this.act);
    const into = Math.max(0, Math.min(this.dist - start, actLength(this.act)));
    return Math.min(1, (start + 0.97 * into) / TOTAL_DISTANCE);
  }

  /** 달린 거리, 동전, 보스 보너스로 계산한 지금까지의 점수 */
  get score() {
    return (
      Math.floor(this.dist / DISTANCE_PER_POINT) +
      this.coins * COIN_VALUE +
      this.bonus +
      (this.arrived ? ARRIVAL_BONUS + this.hp * HP_BONUS : 0)
    );
  }

  /** 화면 위쪽에 크게 보이는 글: 막 이름, 보스 등장과 격파 */
  get banner(): string | null {
    const b = this.battle;
    if (b) {
      if (b.stage === "intro") return `${b.def.name} 등장!`;
      if (b.stage === "defeat" && b.stageTime > 0.3) return `${b.def.name} 격파!`;
      return null;
    }
    return this.actTime < BANNER_SECONDS ? `${this.act + 1}막 · ${ACTS[this.act].label}` : null;
  }

  /** 배너 아래에 보이는 한 줄 안내 */
  get hint(): string | null {
    const b = this.battle;
    if (b) {
      if (b.stage === "intro" || (b.stage === "fight" && b.fight < BOSS_HINT_SECONDS)) return b.def.hint;
      return b.item?.high ? HIGH_ITEM_HINT : null;
    }
    return this.t < HINT_SECONDS ? HINT_START : null;
  }

  /** 높은 아이템 안내는 아이템이 지나가는 곳을 피해 아래쪽에 보여 준다. */
  get hintLow(): boolean {
    return this.battle?.stage === "fight" && !!this.battle.item?.high;
  }

  isCoinTaken(i: number) {
    return this.coinTaken[i];
  }

  isItemTaken(i: number) {
    return this.itemTaken[i];
  }

  /** 새로 생긴 이벤트를 비우면서 돌려준다. */
  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** 보스의 공격이나 아이템이 지금 화면 어디에 있는지 */
  bossX(o: { born: number }) {
    return this.battle ? this.battle.screenX(o, this.viewW, this.playerX) : this.viewW;
  }

  /* ───────── 시간 ───────── */

  /** 화면이 그려진 간격만큼 시간을 흘려 보낸다. 시뮬레이션은 고정 간격으로만 진행한다. */
  advance(seconds: number) {
    this.acc += Math.min(Math.max(0, seconds), 0.1);
    while (this.acc >= STEP) {
      this.step();
      this.acc -= STEP;
    }
  }

  /** 남은 시간의 비율(0~1). 그릴 때 앞 프레임과 섞는 데 쓴다. */
  get alpha() {
    return this.acc / STEP;
  }

  /** 진행을 멈췄다 이어 갈 때 쌓인 시간을 버린다. */
  resetClock() {
    this.acc = 0;
  }

  step() {
    const dt = STEP;
    this.prevDist = this.dist;
    this.prevY = this.y;
    this.prevScroll = this.scroll;
    if (this.phase === "ended") return;
    this.t += dt;

    if (this.phase === "dying" || this.phase === "arrived") {
      this.holdLeft -= dt;
      if (this.holdLeft <= 0) this.finish();
      return;
    }

    this.actTime += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    this.grace = Math.max(0, this.grace - dt);
    if (this.effect) {
      this.effect.left -= dt;
      if (this.effect.left <= 0) {
        this.effect = null;
        this.grace = GRACE_TIME;
      }
    }

    // 배경은 보스전 동안에도 흐르지만, 달린 거리는 보스가 나오는 막의 끝에서 멈춘다.
    const move = this.speed * dt;
    this.scroll += move;
    if (!this.battle) {
      this.dist += move;
      const end = actEnd(this.act);
      if (this.dist >= end) {
        this.dist = end;
        // 질주 아이템의 효과가 남아 있으면 끝난 뒤에 보스가 나온다.
        if (!this.effect) this.startBoss();
      }
    }

    this.moveVertically(dt);
    if (this.phase !== "running") return;
    if (this.battle) {
      this.updateBattle(dt);
      return;
    }
    this.updateHazards();
    this.collectCoins();
    this.collectItems();
  }

  /* ───────── 규칙 ───────── */

  private enterAct(act: number) {
    this.act = act;
    this.actTime = 0;
    this.events.push({ type: "act", act });
  }

  private startBoss() {
    this.battle = new BossFight(BOSSES[this.act]);
    this.events.push({ type: "boss", event: "intro" });
  }

  private updateBattle(dt: number) {
    const b = this.battle!;
    const events: BossEvent[] = b.step(dt, {
      y: this.y,
      invulnerable: this.invulnerable,
      x: this.playerX,
      viewW: this.viewW,
    });
    for (const e of events) {
      if (e.type === "strike") {
        this.damage("shot");
        if (this.phase !== "running") return;
      } else if (e.type === "defeat") {
        this.bonus += e.bonus.reduce((sum, [, v]) => sum + v, 0);
        this.popup = { items: e.bonus, at: this.t };
        this.events.push({ type: "boss", event: "defeat" });
      } else if (e.type === "done") {
        this.finishBoss();
        return;
      } else {
        this.events.push({ type: "boss", event: e.type });
      }
    }
  }

  /** 보스가 쓰러지는 모습이 끝나면 체력이 1칸 돌아오고 다음 막으로, 마지막 막이면 집에 도착한다. */
  private finishBoss() {
    this.battle = null;
    if (this.hp < MAX_HP) {
      this.hp += 1;
      this.events.push({ type: "heal", hp: this.hp });
    }
    if (this.act === ACTS.length - 1) {
      this.arrived = true;
      this.phase = "arrived";
      this.holdLeft = ARRIVAL_HOLD;
      this.effect = null;
    } else {
      this.enterAct(this.act + 1);
    }
  }

  private damage(cause: DamageCause) {
    this.hp -= 1;
    this.hurt = HURT_TIME;
    this.events.push({ type: "damage", hp: this.hp, cause });
    if (this.hp <= 0) {
      this.hp = 0;
      this.phase = "dying";
      this.holdLeft = DEATH_HOLD;
      this.effect = null;
    }
  }

  private moveVertically(dt: number) {
    if (this.riding) {
      this.y = 0;
      this.vy = 0;
      this.jumps = 0;
      return;
    }
    if (this.falling) {
      this.y += this.vy * dt - 0.5 * GRAVITY * dt * dt;
      this.vy -= GRAVITY * dt;
      if (this.y < -78) this.bounceOut(this.falling);
      return;
    }
    if (this.vy !== 0 || this.y > 0) {
      // 등가속도 운동은 이렇게 적분해야 프레임 간격과 무관하게 꼭대기가 같다
      this.y += this.vy * dt - 0.5 * GRAVITY * dt * dt;
      this.vy -= GRAVITY * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.jumps = 0;
        this.bouncing = false;
      }
    }
  }

  /** 바닥까지 떨어지면 체력을 잃고, 구멍 건너편으로 튕겨 올라와 이어 달린다. */
  private bounceOut(gap: Hazard) {
    this.falling = null;
    this.damage("gap");
    if (this.phase !== "running") return;
    const landAt = gap.x + gap.w + 14;
    const air = Math.max(0.45, (landAt - this.dist) / this.speed);
    this.y = 0.1;
    this.vy = (GRAVITY * air) / 2;
    this.jumps = 2;
    this.bouncing = true;
  }

  private updateHazards() {
    const hs = this.level.hazards;
    while (this.hazardIdx < hs.length && hs[this.hazardIdx].x + hs[this.hazardIdx].w + 60 < this.dist) {
      this.hazardIdx++;
    }
    for (let i = this.hazardIdx; i < hs.length && hs[i].x < this.dist + 60; i++) {
      const h = hs[i];
      if (h.type === "gap") {
        const over = this.dist > h.x + PIT_TOLERANCE && this.dist < h.x + h.w - PIT_TOLERANCE;
        if (over && this.y <= 0 && this.vy <= 0 && !this.falling && !this.invulnerable) {
          this.falling = h;
          this.vy = -60;
        }
      } else if (!this.obstacleHit.has(h) && !this.invulnerable) {
        const cx = h.x + h.w / 2;
        const touching =
          Math.abs(this.dist - cx) < h.w / 2 + PLAYER_HALF && this.y < h.h - OBSTACLE_SLACK;
        if (touching) {
          this.obstacleHit.add(h);
          this.damage("obstacle");
        }
      }
      if (this.phase !== "running") return;
    }
  }

  private collectCoins() {
    const cs = this.level.coins;
    while (this.coinIdx < cs.length && this.coinTaken[this.coinIdx] && cs[this.coinIdx].x < this.dist) {
      this.coinIdx++;
    }
    const sweep = this.effect !== null;
    for (let i = this.coinIdx; i < cs.length && cs[i].x < this.dist + COIN_REACH; i++) {
      if (this.coinTaken[i]) continue;
      const c = cs[i];
      const near = Math.abs(c.x - this.dist) < COIN_REACH;
      const reachable = c.y >= this.y - 8 && c.y <= this.y + PLAYER_H + 8;
      if (sweep || (near && reachable)) {
        this.coinTaken[i] = true;
        this.coins += 1;
      }
    }
  }

  private collectItems() {
    if (this.effect) return;
    const its = this.level.items;
    while (this.itemIdx < its.length && its[this.itemIdx].x + 60 < this.dist) this.itemIdx++;
    for (let i = this.itemIdx; i < its.length && its[i].x < this.dist + ITEM_REACH; i++) {
      if (this.itemTaken[i]) continue;
      const reachable = ITEM_HEIGHT >= this.y - 8 && ITEM_HEIGHT <= this.y + PLAYER_H + 8;
      if (Math.abs(its[i].x - this.dist) < ITEM_REACH && reachable) {
        this.itemTaken[i] = true;
        const kind = its[i].kind;
        this.effect = {
          kind,
          left: kind === "tonic" ? TONIC.duration : RIDE.duration,
        };
        this.events.push({ type: "item", kind });
        if (kind !== "tonic") {
          this.y = 0;
          this.vy = 0;
          this.jumps = 0;
        }
        return;
      }
    }
  }

  private finish() {
    const arrived = this.arrived;
    this.phase = "ended";
    const act = this.act;
    this.result = {
      ending: arrived ? "true" : (`sad-${act + 1}` as EndingId),
      arrived,
      act,
      score: 0,
      coins: this.coins,
      hp: this.hp,
      progress: this.progress,
    };
    this.result.score = this.score;
    this.events.push({ type: "ended", result: this.result });
  }

  /** 시작 안내가 보이는 시간. 이 동안에는 구멍과 장애물이 없다. */
  static readonly startClear = START_CLEAR_SECONDS;
  static readonly actCount = ACTS.length;
}
