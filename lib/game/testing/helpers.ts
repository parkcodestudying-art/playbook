import { STEP, actEnd, actStart } from "@/lib/game/config";
import { Engine, type GameEvent } from "@/lib/game/engine";
import type { Level } from "@/lib/game/level";

/** 테스트용 빈 길. 구멍, 장애물, 동전, 아이템이 하나도 없다. */
export const emptyLevel = (patch: Partial<Level> = {}): Level => ({
  seed: 0,
  hazards: [],
  coins: [],
  items: [],
  ...patch,
});

/** 막 하나를 정해 그 막의 시작에서 출발하는 엔진 */
export function engineAt(act: number, patch: Partial<Level> = {}, viewW = 640) {
  const g = new Engine({ level: emptyLevel(patch), viewW });
  g.dist = g.prevDist = actStart(act);
  g.act = act;
  g.actTime = 99;
  return g;
}

/** 그 막의 보스가 막 나타나는 순간의 엔진 */
export function bossEngine(act: number, viewW = 640) {
  const g = engineAt(act, {}, viewW);
  g.dist = g.prevDist = actEnd(act);
  g.step();
  if (!g.battle) throw new Error("보스가 나오지 않았습니다");
  return g;
}

export const run = (g: Engine, seconds: number) => {
  for (let i = 0; i < seconds / STEP; i++) g.step();
};

/** 조건이 될 때까지 한 단계씩 진행한다. 제한 시간을 넘으면 실패로 본다. */
export function stepUntil(g: Engine, done: () => boolean, maxSeconds = 120) {
  let left = Math.ceil(maxSeconds / STEP);
  while (!done()) {
    if (--left < 0 || g.phase !== "running") throw new Error("조건이 이루어지지 않았습니다");
    g.step();
  }
}

/** 진행하면서 쌓인 이벤트를 모두 모은다. */
export class Recorder {
  events: GameEvent[] = [];
  constructor(private g: Engine) {}
  step() {
    this.g.step();
    this.events.push(...this.g.drainEvents());
  }
  count(match: (e: GameEvent) => boolean) {
    return this.events.filter(match).length;
  }
  get damage() {
    return this.count((e) => e.type === "damage");
  }
  boss(kind: string) {
    return this.count((e) => e.type === "boss" && e.event === kind);
  }
}
