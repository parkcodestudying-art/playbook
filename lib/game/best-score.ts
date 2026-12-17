/**
 * 이 기기의 브라우저에 남기는 최고 점수.
 * 저장소가 막혀 있어도(사생활 보호 모드 등) 예외 없이 동작하고, 그 방문 동안은 메모리에 기억한다.
 */
/**
 * 점수 계산이 보스 보너스로 달라졌으므로 키를 새로 정했다. 예전 키(commute-runner:best-score)에 남은 값은
 * 읽지도 비교하지도 않는다.
 */
export const BEST_SCORE_KEY = "commute-runner:best-score:v2";

let memoryBest = 0;
const listeners = new Set<() => void>();

function readStored(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const n = raw === null ? 0 : Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** 저장된 값과 이번 방문에서 기억한 값 중 큰 쪽 */
export function getBestScore(): number {
  return Math.max(memoryBest, readStored());
}

/** 서버가 그린 첫 화면에는 저장된 값이 없다. */
export const getServerBestScore = () => 0;

export function subscribeBestScore(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === BEST_SCORE_KEY || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export interface RecordOutcome {
  best: number;
  previous: number;
  /** 이번 점수가 기존 최고 점수를 넘었는가 */
  isRecord: boolean;
}

/** 끝난 판의 점수를 기록한다. 더 높을 때만 최고 점수가 바뀐다. */
export function recordScore(score: number): RecordOutcome {
  const previous = getBestScore();
  if (score <= previous) return { best: previous, previous, isRecord: false };
  memoryBest = score;
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // 저장이 막혀 있어도 이번 방문 동안은 메모리 값으로 보여 준다.
  }
  listeners.forEach((l) => l());
  return { best: score, previous, isRecord: true };
}

/** 테스트에서 방문 사이를 흉내 낼 때 쓴다. */
export function resetBestScoreMemory() {
  memoryBest = 0;
}
