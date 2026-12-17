/**
 * 게임 규칙의 상수. 길이와 거리는 프로토타입과 같은 단위를 씁니다(주인공 키 66, 1막 속도 초당 190).
 * 숫자는 docs/specs/story-run-mvp/spec.md의 "한 판의 규칙"과 docs/specs/boss-battle-and-endings/spec.md에서 옵니다.
 */

/** 장면의 논리 높이. 가로 폭은 화면 비율에 따라 VIEW_MIN_W~VIEW_MAX_W 사이에서 정해진다. */
export const VIEW_H = 360;
export const VIEW_MIN_W = 350;
export const VIEW_MAX_W = 640;
export const GROUND = 292;
export const PLAYER_H = 66;

export const BASE_SPEED = 190;
export const MAX_HP = 3;

export const GRAVITY = 1500;
export const JUMP1 = 540;
export const JUMP2 = 420;

export const GAP_NARROW = 84;
export const GAP_WIDE = 160;
/** 구멍 가장자리에서 이만큼 안쪽으로 들어와야 빠진다. */
export const PIT_TOLERANCE = 6;

/** 시뮬레이션은 이 간격으로만 진행한다. 화면 주사율과 무관하게 판정과 길이가 같아진다. */
export const STEP = 1 / 120;

export const HURT_TIME = 1;
export const GRACE_TIME = 1;
export const TONIC = { duration: 3, multiplier: 1.7 };
export const RIDE = { duration: 4, multiplier: 2.5 };

export const COIN_VALUE = 20;
export const ARRIVAL_BONUS = 2000;
/** 보스를 쓰러뜨렸을 때 더 받는 점수. 보스마다 최대 1,000점. */
export const BOSS_BONUS = { defeat: 500, clean: 300, swift: 200 } as const;
export const HP_BONUS = 500;
/** 점수 = 달린 거리 / 10 + … */
export const DISTANCE_PER_POINT = 10;

/** 보스의 공격과 보스전 아이템이 나타나서 주인공에게 닿기까지 걸리는 시간. */
export const SHOT_FLIGHT = 1.5;

export const START_CLEAR_SECONDS = 3;
export const DEATH_HOLD = 1.3;
export const ARRIVAL_HOLD = 1.2;

export type ActId = "sciencepark" | "hanriver" | "highway" | "home";
export type ObstacleKind =
  | "cart"
  | "cone"
  | "bike"
  | "pigeon"
  | "barrier"
  | "tire"
  | "trash"
  | "cat";
/** 질주 아이템. 달리는 구간에서 먹으면 잠깐 빠르게 건너간다. */
export type ItemKind = "tonic" | "bus";

export const OBSTACLE_SIZE: Record<ObstacleKind, [number, number]> = {
  cart: [40, 38],
  cone: [24, 30],
  bike: [50, 36],
  pigeon: [26, 22],
  barrier: [46, 34],
  tire: [34, 32],
  trash: [38, 34],
  cat: [34, 26],
};

export interface ActDef {
  id: ActId;
  label: string;
  /** 보스 앞까지 기본 속도로 달리는 길이(초). 막 길이 = duration × 속도. */
  duration: number;
  /** 1막 속도를 1로 본 배수. */
  speed: number;
  obstacles: [ObstacleKind, ObstacleKind];
}

export const ACTS: readonly ActDef[] = [
  { id: "sciencepark", label: "LG 사이언스 파크", duration: 26, speed: 1.0, obstacles: ["cart", "cone"] },
  { id: "hanriver", label: "한강", duration: 28, speed: 1.05, obstacles: ["bike", "pigeon"] },
  { id: "highway", label: "고속도로", duration: 28, speed: 1.13, obstacles: ["barrier", "tire"] },
  { id: "home", label: "집 근처", duration: 28, speed: 1.21, obstacles: ["trash", "cat"] },
];

export const actSpeed = (act: number) => BASE_SPEED * ACTS[act].speed;
export const actLength = (act: number) => ACTS[act].duration * actSpeed(act);
export const actStart = (act: number) => {
  let d = 0;
  for (let i = 0; i < act; i++) d += actLength(i);
  return d;
};
/** 막의 달리는 구간이 끝나는 곳. 여기서 보스가 나온다. */
export const actEnd = (act: number) => actStart(act) + actLength(act);
export const TOTAL_DISTANCE = ACTS.reduce((s, _a, i) => s + actLength(i), 0);

/** 가로 폭에 따른 주인공의 화면 위치. 폭 350에서는 58~60이라 4막에서도 장애물이 1.2초 이상 보인다. */
export const playerScreenX = (viewW: number) =>
  Math.min(130, Math.max(58, viewW * 0.17));
