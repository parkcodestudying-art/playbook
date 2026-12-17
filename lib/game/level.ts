import {
  ACTS,
  GAP_NARROW,
  GAP_WIDE,
  GRAVITY,
  JUMP1,
  JUMP2,
  OBSTACLE_SIZE,
  RIDE,
  SHOT_FLIGHT,
  TONIC,
  actSpeed,
  actStart,
  type ItemKind,
  type ObstacleKind,
} from "@/lib/game/config";
import { createRng } from "@/lib/game/rng";

/**
 * 한 판의 길 배치. 모든 위치는 "달린 거리" 단위이고,
 * x는 그것이 주인공의 발밑에 닿는 순간의 거리(앞쪽 가장자리)입니다.
 */
export interface Hazard {
  type: "gap" | "obstacle";
  act: number;
  x: number;
  w: number;
  /** 장애물의 높이. 구멍은 0. */
  h: number;
  wide: boolean;
  kind?: ObstacleKind;
}

export interface Coin {
  x: number;
  /** 바닥에서 동전 가운데까지의 높이 */
  y: number;
}

export interface ItemSpawn {
  kind: ItemKind;
  act: number;
  x: number;
}

export interface ShotPlan {
  /** 공격이 시작된 뒤 탄이 나가는 시각(초) */
  offset: number;
  kind: "call" | "talk";
  height: "low" | "high";
}

export interface AttackPlan {
  act: number;
  x: number;
  shots: ShotPlan[];
  hints: { offset: number; text: string }[];
  /** 상사가 나타나서 물러날 때까지(초) */
  duration: number;
}

export interface Level {
  seed: number;
  hazards: Hazard[];
  coins: Coin[];
  items: ItemSpawn[];
  attacks: AttackPlan[];
}

/** 아이템 효과가 달려서 덮는 길이(그 막의 기본 속도로 달린 초 단위). */
export const itemZoneLength = (kind: ItemKind) =>
  kind === "tonic" ? TONIC.duration * TONIC.multiplier : RIDE.duration * RIDE.multiplier;

const CALL_HINT = "벨소리가 울리면 박자에 맞춰 점프!";
const TALK_HINT = "낮은 말풍선은 점프, 높은 말풍선은 그냥 달리기!";

type Call = (offsets: number[]) => ShotPlan[];
const calls: Call = (offsets) =>
  offsets.map((offset) => ({ offset, kind: "call" as const, height: "low" as const }));
const talks = (offsets: number[], heights: ("low" | "high")[]): ShotPlan[] =>
  offsets.map((offset, i) => ({ offset, kind: "talk" as const, height: heights[i] }));
const beats = (start: number, interval: number, n: number) =>
  Array.from({ length: n }, (_, i) => start + i * interval);

interface ActScript {
  /** 구멍과 장애물이 나오는 시각(막이 시작하고 기본 속도로 달린 초) */
  hazards: number[];
  gaps: [number, number];
  wide: [number, number];
  items: { kind: ItemKind; at: number }[];
  attacks: { at: number; shots: ShotPlan[]; hints: { offset: number; text: string }[] }[];
}

const interval = (act: number) => ACTS[act].shotInterval;

const SCRIPTS: ActScript[] = [
  {
    hazards: [4.0, 6.8, 9.6, 13.0, 15.8, 18.6, 24.0, 27.0],
    gaps: [3, 3],
    wide: [0, 0],
    items: [
      { kind: "bus", at: 12.0 },
      { kind: "tonic", at: 25.6 },
    ],
    attacks: [
      {
        at: 32.4,
        shots: calls(beats(1.5, interval(0), 3)),
        hints: [{ offset: 0.1, text: CALL_HINT }],
      },
    ],
  },
  {
    hazards: [3.6, 6.0, 8.4, 10.8, 13.6, 16.0, 18.4, 20.8, 24.4, 26.8, 29.2, 31.6, 34.0],
    gaps: [4, 5],
    wide: [1, 2],
    items: [{ kind: "subway", at: 12.4 }],
    attacks: [
      {
        at: 36.0,
        shots: talks(beats(1.5, interval(1), 4), ["low", "high", "low", "high"]),
        hints: [{ offset: 0.1, text: TALK_HINT }],
      },
    ],
  },
  {
    hazards: [3.4, 5.5, 7.6, 9.7, 11.8, 14.5, 16.6, 18.7, 20.8, 25.4, 27.5, 29.6, 31.7, 33.8, 35.9],
    gaps: [5, 5],
    wide: [2, 2],
    items: [{ kind: "bus", at: 13.4 }],
    attacks: [
      {
        at: 37.4,
        shots: calls(beats(1.5, interval(2), 3)),
        hints: [{ offset: 0.1, text: CALL_HINT }],
      },
    ],
  },
  {
    hazards: [3.4, 5.3, 7.2, 9.1, 11.0, 13.6, 15.5, 19.7, 21.6, 23.5, 25.4, 27.3, 29.2, 31.1],
    gaps: [5, 5],
    wide: [3, 3],
    items: [{ kind: "tonic", at: 12.6 }],
    attacks: [
      {
        at: 32.4,
        shots: [
          ...calls(beats(1.5, interval(3), 3)),
          ...talks(beats(5.7, interval(3), 4), ["low", "high", "high", "low"]),
        ],
        hints: [
          { offset: 0.1, text: CALL_HINT },
          { offset: 4.2, text: TALK_HINT },
        ],
      },
    ],
  },
];

/** 물러가는 데 걸리는 시간 */
const RETREAT = 1;

/** 구멍 위의 동전이 따라가는 점프 궤적. 넓은 구멍은 첫 점프의 꼭대기에서 한 번 더 뛴다. */
function jumpPath(wide: boolean, speed: number) {
  const pts: { dx: number; y: number }[] = [];
  let t = 0;
  let y = 0;
  let vy = JUMP1;
  let used = !wide;
  while (t < 3) {
    t += 0.01;
    y += vy * 0.01;
    vy -= GRAVITY * 0.01;
    if (!used && vy <= 0) {
      vy = JUMP2;
      used = true;
    }
    if (y <= 0) break;
    pts.push({ dx: t * speed, y });
  }
  return pts;
}

function pickGaps(rng: () => number, slots: number, count: number) {
  // 구멍끼리는 바로 붙지 않게 고른다.
  for (let tries = 0; tries < 500; tries++) {
    const chosen = new Set<number>();
    while (chosen.size < count) chosen.add(Math.floor(rng() * slots));
    const sorted = [...chosen].sort((a, b) => a - b);
    if (sorted.every((v, i) => i === 0 || v - sorted[i - 1] > 1)) return sorted;
  }
  throw new Error("구멍 배치를 만들지 못했습니다");
}

const randInt = (rng: () => number, [lo, hi]: [number, number]) =>
  lo + Math.floor(rng() * (hi - lo + 1));

export function buildLevel(seed: number): Level {
  const rng = createRng(seed);
  const hazards: Hazard[] = [];
  const items: ItemSpawn[] = [];
  const attacks: AttackPlan[] = [];
  const coins: Coin[] = [];

  // 1막 시작 길에 놓는 동전: 달리기만 해도 먹는다
  for (let i = 0; i < 6; i++) coins.push({ x: 420 + i * 26, y: 26 });

  SCRIPTS.forEach((script, act) => {
    const v = actSpeed(act);
    const base = actStart(act);
    const at = (n: number) => base + n * v;

    const gapSlots = pickGaps(rng, script.hazards.length, randInt(rng, script.gaps));
    const wideCount = randInt(rng, script.wide);
    // 넓은 구멍은 막의 첫 위험이 아닌 구멍 가운데서 고른다.
    const wideSet = new Set<number>();
    const candidates = gapSlots.filter((s) => s > 0);
    while (wideSet.size < Math.min(wideCount, candidates.length)) {
      wideSet.add(candidates[Math.floor(rng() * candidates.length)]);
    }

    const actHazards: Hazard[] = script.hazards.map((n, slot) => {
      if (gapSlots.includes(slot)) {
        const wide = wideSet.has(slot);
        return { type: "gap", act, x: at(n), w: (wide ? GAP_WIDE : GAP_NARROW) * ACTS[act].speed, h: 0, wide };
      }
      const kind = ACTS[act].obstacles[Math.floor(rng() * 2)];
      const [w, h] = OBSTACLE_SIZE[kind];
      return { type: "obstacle", act, x: at(n), w, h, wide: false, kind };
    });
    hazards.push(...actHazards);

    for (const it of script.items) items.push({ kind: it.kind, act, x: at(it.at) });

    for (const a of script.attacks) {
      const last = Math.max(...a.shots.map((s) => s.offset));
      attacks.push({
        act,
        x: at(a.at),
        shots: a.shots,
        hints: a.hints,
        duration: last + SHOT_FLIGHT + RETREAT,
      });
    }

    // 동전
    actHazards.forEach((h, i) => {
      if (h.type === "obstacle") {
        const cx = h.x + h.w / 2;
        for (const k of [-1, 0, 1]) coins.push({ x: cx + k * 30, y: 108 - 12 * k * k });
      } else {
        const path = jumpPath(h.wide, v);
        const span = path[path.length - 1].dx;
        const from = h.x - (span - h.w) / 2;
        const count = h.wide ? 8 : 5;
        for (let c = 0; c < count; c++) {
          const p = path[Math.round(((c + 0.7) / (count + 0.4)) * (path.length - 1))];
          coins.push({ x: from + p.dx, y: p.y + 30 });
        }
      }
      // 위험과 다음 위험 사이의 한가운데에 땅 위 동전 세 개
      const next = actHazards[i + 1];
      if (next && i % 4 === 1) {
        const hasItem = items.some((it) => it.x > h.x && it.x < next.x);
        if (!hasItem) {
          const mid = (h.x + h.w + next.x) / 2;
          for (let c = -1; c <= 1; c++) coins.push({ x: mid + c * 26, y: 26 });
        }
      }
    });
  });

  coins.sort((a, b) => a.x - b.x);
  return { seed, hazards, coins, items, attacks };
}
