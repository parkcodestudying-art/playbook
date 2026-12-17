import {
  ACTS,
  GAP_NARROW,
  GAP_WIDE,
  GRAVITY,
  JUMP1,
  JUMP2,
  OBSTACLE_SIZE,
  RIDE,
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

export interface Level {
  seed: number;
  hazards: Hazard[];
  coins: Coin[];
  items: ItemSpawn[];
}

/** 아이템 효과가 달려서 덮는 길이(그 막의 기본 속도로 달린 초 단위). */
export const itemZoneLength = (kind: ItemKind) =>
  kind === "tonic" ? TONIC.duration * TONIC.multiplier : RIDE.duration * RIDE.multiplier;

interface ActScript {
  /** 구멍과 장애물이 나오는 시각(막이 시작하고 기본 속도로 달린 초) */
  hazards: number[];
  gaps: [number, number];
  wide: [number, number];
  items: { kind: ItemKind; at: number }[];
}

/**
 * 막마다 달리는 구간의 배치. 시각은 그 막이 시작하고 기본 속도로 달린 초입니다.
 * 막의 끝(1막 26초, 2~4막 28초)에서 보스가 나오므로 마지막 위험은 그보다 2초 이상 앞에 둡니다.
 * 질주 아이템은 막마다 하나이고, 효과가 끝나는 자리와 그 뒤 1초에는 구멍이 없습니다.
 */
const SCRIPTS: ActScript[] = [
  {
    hazards: [4.0, 6.8, 9.6, 12.4, 15.2, 18.0, 23.0],
    gaps: [2, 3],
    wide: [0, 0],
    items: [{ kind: "bus", at: 11.0 }],
  },
  {
    hazards: [3.6, 6.0, 8.4, 10.8, 13.6, 15.8, 20.0, 22.4, 24.8],
    gaps: [3, 4],
    wide: [1, 2],
    items: [{ kind: "tonic", at: 12.4 }],
  },
  {
    hazards: [3.4, 5.5, 7.6, 10.4, 12.6, 14.8, 17.0, 21.0, 23.0, 25.0],
    gaps: [4, 4],
    wide: [2, 2],
    items: [{ kind: "bus", at: 9.0 }],
  },
  {
    hazards: [3.4, 5.3, 7.2, 9.1, 11.0, 13.6, 15.5, 19.4, 21.3, 23.2, 25.1],
    gaps: [4, 4],
    wide: [3, 3],
    items: [{ kind: "tonic", at: 12.0 }],
  },
];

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

    // 동전
    actHazards.forEach((h) => {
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
    });
  });

  coins.sort((a, b) => a.x - b.x);
  return { seed, hazards, coins, items };
}
