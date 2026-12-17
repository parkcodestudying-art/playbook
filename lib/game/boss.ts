import { BOSS_BONUS, PLAYER_H, SHOT_FLIGHT } from "@/lib/game/config";

/**
 * 막마다 나오는 보스와 보스전의 규칙.
 * 숫자는 docs/specs/boss-battle-and-endings/spec.md의 "보스전 규칙"에서 옵니다.
 * 보스는 막의 끝에서 나타나 쓰러뜨리기 전에는 물러가지 않고, 주인공은 점프와 더블 점프만으로
 * 공격을 피하다가 빛나는 보스전 아이템을 먹으면 아이템이 저절로 날아가 보스를 맞힌다.
 */

export type BossKind = "team" | "chief" | "client" | "issue";
export type ShotKind = "call" | "talk" | "paper" | "alert";
export type WeaponKind = "report" | "leave" | "contract" | "hotfix";
export type ItemHeight = "low" | "high";

export interface BossDef {
  kind: BossKind;
  name: string;
  /** 공격의 모양 */
  shot: ShotKind;
  /** 보스전 아이템의 모양 */
  weapon: WeaponKind;
  /** 공격 사이의 간격(초) */
  beat: number;
  /**
   * 보스 체력이 3, 2, 1칸일 때 오는 공격 묶음.
   * L: 낮은 공격, H: 높은 공격, P: 0.45초 차이로 오는 낮은 공격 둘(연속)
   */
  waves: readonly [string, string, string];
  /** 묶음 뒤에 오는 보스전 아이템의 높이 */
  items: readonly [ItemHeight, ItemHeight, ItemHeight];
  /** 등장할 때 보여 주는 피하는 법 */
  hint: string;
}

export const BOSSES: readonly BossDef[] = [
  { kind: "team", name: "팀장", shot: "call", weapon: "report", beat: 1.3, waves: ["L", "LL", "LL"], items: ["low", "low", "low"], hint: "전화는 점프! 빛나는 보고서를 먹으면 반격합니다" },
  { kind: "chief", name: "부장", shot: "talk", weapon: "leave", beat: 1.25, waves: ["LH", "HL", "LH"], items: ["low", "low", "low"], hint: "낮은 말풍선은 점프, 높은 말풍선은 그냥 달리기!" },
  { kind: "client", name: "고객사", shot: "paper", weapon: "contract", beat: 1.3, waves: ["P", "LP", "PP"], items: ["low", "high", "low"], hint: "수정 요청은 두 장씩! 더블 점프로 넘으세요" },
  { kind: "issue", name: "긴급 이슈", shot: "alert", weapon: "hotfix", beat: 1.2, waves: ["LH", "PH", "LPH"], items: ["low", "high", "high"], hint: "긴급 이슈! 낮고, 높고, 두 개씩 몰려옵니다" },
];

export const BOSS_HP = 3;
export const HIGH_ITEM_HINT = "높은 아이템은 더블 점프!";

/** 보스가 나타나서 첫 공격이 시작되기까지 */
export const INTRO = 1.5;
/** 아이템을 먹은 뒤 보스에게 맞기까지 */
export const THROW = 0.42;
/** 쓰러지는 데 걸리는 시간 */
export const DEFEAT = 1.4;
/** 연속 공격의 두 번째가 오기까지 */
export const PAIR = 0.45;
/** 아이템이 보스를 맞힌 뒤 다음 공격이 시작되기까지 */
export const REST = 0.6;
/** 아이템을 놓친 뒤 같은 공격 묶음이 다시 시작되기까지 */
export const RETRY = 0.2;
/** 낮은 아이템은 점프 한 번, 높은 아이템은 더블 점프로만 닿는 높이 */
export const LOW_ITEM = 86;
export const HIGH_ITEM = 182;

/** 공격과 아이템이 화면에 나타나는 자리: 보스 쪽 오른쪽 끝에서 안으로 */
const SPAWN_INSET = 100;
/** 공격이 주인공에게 닿았다고 보는 가로 거리 */
const SHOT_REACH = 22;
const ITEM_REACH = 28;
/** 낮은 공격에 맞는 발 높이의 위쪽 한계, 높은 공격에 맞는 몸의 범위 */
const LOW_HIT_BELOW = 34;
const HIGH_HIT_TOP = 92;
const HIGH_HIT_BOTTOM = 124;

export interface BossShot {
  /** 이 공격이 나타난 시각(보스전 시계) */
  born: number;
  high: boolean;
  hit: boolean;
  /** 이 보스전에서 몇 번째로 나온 공격인가 */
  n: number;
}

export interface BossItem {
  born: number;
  high: boolean;
}

export interface Thrown {
  /** 먹은 시각 */
  at: number;
  /** 던진 높이 */
  y: number;
}

export type BossStage = "intro" | "fight" | "defeat";

export type BossEvent =
  | { type: "strike" }
  | { type: "catch" }
  | { type: "miss" }
  | { type: "impact" }
  | { type: "defeat"; bonus: [string, number][] }
  | { type: "done" };

interface Wave {
  shots: { born: number; high: boolean }[];
  item: BossItem;
}

export interface BossPlayer {
  y: number;
  /** 지금 다치지 않는 상태인가(다친 직후, 질주 아이템 뒤 등) */
  invulnerable: boolean;
  x: number;
  viewW: number;
}

export class BossFight {
  stage: BossStage = "intro";
  /** 지금 단계가 시작된 뒤 지난 시간 */
  stageTime = 0;
  /** 이 보스전이 시작된 뒤 지난 시간 */
  time = 0;
  /** 공격이 시작된 뒤 지난 시간. 모든 공격과 아이템의 시각이 이 시계를 쓴다. */
  fight = 0;
  bossHp = BOSS_HP;
  bossHurt = 0;
  /** 마지막으로 보스를 맞힌 시각(보스전 시계) */
  impactAt = -9;
  lastShotAt = -9;
  shots: BossShot[] = [];
  /** 아직 나타나지 않은 앞으로의 공격 묶음 */
  plan: Wave | null = null;
  item: BossItem | null = null;
  thrown: Thrown | null = null;
  /** 지금까지 나온 공격의 수 */
  shotsFired = 0;
  misses = 0;
  damaged = false;
  popup: [string, number][] | null = null;

  private waveAt = 0;

  constructor(readonly def: BossDef) {}

  /** 공격 하나가 화면 어디에 있는지. 보스 쪽에서 나타나 1.5초 동안 주인공에게 날아온다. */
  screenX(o: { born: number }, viewW: number, playerX: number, at = this.fight) {
    const x0 = viewW - SPAWN_INSET;
    return x0 + ((playerX - x0) * (at - o.born)) / SHOT_FLIGHT;
  }

  /** 지금 보스가 어떤 표정과 자세인가 */
  get mood(): "idle" | "atk" | "hurt" {
    if (this.stage === "defeat" || this.bossHurt > 0) return "hurt";
    return this.fight - this.lastShotAt < 0.45 ? "atk" : "idle";
  }

  step(dt: number, p: BossPlayer): BossEvent[] {
    const out: BossEvent[] = [];
    this.time += dt;
    this.stageTime += dt;
    this.bossHurt = Math.max(0, this.bossHurt - dt);

    if (this.stage === "intro") {
      if (this.stageTime >= INTRO) {
        this.stage = "fight";
        this.stageTime = 0;
        this.startWave();
      }
      return out;
    }
    if (this.stage === "defeat") {
      if (this.stageTime >= DEFEAT) out.push({ type: "done" });
      return out;
    }

    this.fight += dt;
    this.spawn();

    for (const s of this.shots) {
      if (s.hit || p.invulnerable || Math.abs(this.screenX(s, p.viewW, p.x) - p.x) >= SHOT_REACH) continue;
      const struck = s.high ? p.y + PLAYER_H > HIGH_HIT_TOP && p.y < HIGH_HIT_BOTTOM : p.y < LOW_HIT_BELOW;
      if (struck) {
        s.hit = true;
        this.damaged = true;
        out.push({ type: "strike" });
      }
    }
    this.shots = this.shots.filter((s) => this.fight - s.born < SHOT_FLIGHT + 0.9);

    if (this.item) {
      const x = this.screenX(this.item, p.viewW, p.x);
      const h = this.item.high ? HIGH_ITEM : LOW_ITEM;
      if (Math.abs(x - p.x) < ITEM_REACH && h >= p.y - 8 && h <= p.y + PLAYER_H + 8) {
        this.thrown = { at: this.fight, y: p.y + 40 };
        this.item = null;
        out.push({ type: "catch" });
      } else if (x < p.x - 40) {
        this.item = null;
        this.misses++;
        this.waveAt = this.fight + RETRY;
        out.push({ type: "miss" });
      }
    }

    if (this.thrown && this.fight >= this.thrown.at + THROW) {
      this.thrown = null;
      this.bossHp--;
      this.bossHurt = 0.7;
      this.impactAt = this.time;
      out.push({ type: "impact" });
      if (this.bossHp <= 0) {
        this.defeat(out);
        return out;
      }
      this.waveAt = this.fight + REST;
    }

    if (this.waveAt && this.fight >= this.waveAt) {
      this.waveAt = 0;
      this.startWave();
    }
    return out;
  }

  /** 지금 체력에 맞는 공격 묶음을 준비한다. 아이템을 놓친 뒤에는 같은 묶음이 다시 온다. */
  private startWave() {
    const i = BOSS_HP - this.bossHp;
    const beat = this.def.beat;
    let t = this.fight + 0.05;
    const shots: Wave["shots"] = [];
    for (const c of this.def.waves[i]) {
      if (c === "P") {
        shots.push({ born: t, high: false }, { born: t + PAIR, high: false });
        t += PAIR + beat;
      } else {
        shots.push({ born: t, high: c === "H" });
        t += beat;
      }
    }
    this.plan = { shots, item: { born: t, high: this.def.items[i] === "high" } };
  }

  private spawn() {
    const plan = this.plan;
    if (!plan) return;
    while (plan.shots.length && this.fight >= plan.shots[0].born) {
      const next = plan.shots.shift()!;
      this.shots.push({ ...next, hit: false, n: this.shotsFired++ });
      this.lastShotAt = this.fight;
    }
    if (!plan.shots.length && this.fight >= plan.item.born) {
      this.item = plan.item;
      this.plan = null;
    }
  }

  private defeat(out: BossEvent[]) {
    this.stage = "defeat";
    this.stageTime = 0;
    this.shots = [];
    this.plan = null;
    this.item = null;
    const bonus: [string, number][] = [["격파", BOSS_BONUS.defeat]];
    if (!this.damaged) bonus.push(["무피해", BOSS_BONUS.clean]);
    if (!this.misses) bonus.push(["한 번에", BOSS_BONUS.swift]);
    this.popup = bonus;
    out.push({ type: "defeat", bonus });
  }
}
