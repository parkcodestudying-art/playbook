import { describe, expect, test } from "vitest";

import {
  ACTS,
  ARRIVAL_BONUS,
  COIN_VALUE,
  GAP_NARROW,
  GAP_WIDE,
  HP_BONUS,
  RIDE,
  STEP,
  TONIC,
  TOTAL_DISTANCE,
  actSpeed,
  actStart,
} from "@/lib/game/config";
import { Engine } from "@/lib/game/engine";
import type { AttackPlan, Hazard, Level } from "@/lib/game/level";
import { createBot, runWithBot } from "@/lib/game/testing/bot";

const emptyLevel = (patch: Partial<Level> = {}): Level => ({
  seed: 0,
  hazards: [],
  coins: [],
  items: [],
  attacks: [],
  ...patch,
});

/** 막 하나를 정해 그 막의 시작에서 출발하는 엔진 */
function engineAt(act: number, patch: Partial<Level> = {}, viewW = 640) {
  const g = new Engine({ level: emptyLevel(patch), viewW });
  g.dist = g.prevDist = actStart(act);
  g.act = act;
  g.actTime = 99;
  return g;
}

const gapAt = (act: number, x: number, wide = false): Hazard => ({
  type: "gap",
  act,
  x,
  w: (wide ? GAP_WIDE : GAP_NARROW) * ACTS[act].speed,
  h: 0,
  wide,
});

const obstacleAt = (act: number, x: number, w = 40, h = 38): Hazard => ({
  type: "obstacle",
  act,
  x,
  w,
  h,
  wide: false,
  kind: "cart",
});

const run = (g: Engine, seconds: number) => {
  for (let i = 0; i < seconds / STEP; i++) g.step();
};

describe("점프", () => {
  test("눌렀을 때 한 번 뛰고, 공중에서 한 번 더 뛰며, 땅에 닿기 전 세 번째는 무시한다", () => {
    const g = engineAt(0);
    g.jump();
    expect(g.vy).toBe(540);
    run(g, 0.2);
    g.jump();
    expect(g.vy).toBeGreaterThan(300);
    expect(g.jumps).toBe(2);
    const before = g.vy;
    g.jump();
    expect(g.vy).toBe(before);
    run(g, 2);
    expect(g.y).toBe(0);
    g.jump();
    expect(g.vy).toBe(540);
  });

  test("점프 한 번은 약 0.72초 동안 떠 있고 꼭대기는 약 97이다", () => {
    const g = engineAt(0);
    g.jump();
    let apex = 0;
    let air = 0;
    while (g.y > 0 || air === 0) {
      g.step();
      air += STEP;
      apex = Math.max(apex, g.y);
    }
    expect(air).toBeCloseTo(0.72, 1);
    expect(apex).toBeGreaterThan(95);
    expect(apex).toBeLessThan(97.5);
  });
});

describe("구멍", () => {
  const trial = (act: number, wide: boolean, pressAt: number, double: boolean) => {
    const gap = gapAt(act, actStart(act) + 900, wide);
    const g = engineAt(act, { hazards: [gap] });
    let pressed = false;
    let second = false;
    while (g.dist < gap.x + gap.w + 400 && g.phase === "running") {
      if (!pressed && g.dist >= gap.x - pressAt) {
        g.jump();
        pressed = true;
      }
      if (double && pressed && !second && g.jumps === 1 && g.vy <= 0) {
        g.jump();
        second = true;
      }
      g.step();
    }
    return g.hp;
  };

  test.each([0, 1, 2, 3])("%i막 속도에서 좁은 구멍은 점프 한 번으로 넘을 수 있다", (act) => {
    const results: number[] = [];
    for (let d = 0; d <= 300; d += 2) results.push(trial(act, false, d, false));
    expect(results.some((hp) => hp === 3)).toBe(true);
    // 뛰는 순간의 여유(점프 거리에서 구멍 폭을 뺀 만큼)가 0.25초 이상 남는다
    const window = results.filter((hp) => hp === 3).length * 2;
    expect(window / actSpeed(act)).toBeGreaterThan(0.25);
  });

  test.each([0, 1, 2, 3])(
    "%i막 속도에서 넓은 구멍은 어느 지점에서 뛰어도 점프 한 번으로는 못 넘고 더블 점프로는 넘는다",
    (act) => {
      for (let d = 0; d <= 320; d += 1) expect(trial(act, true, d, false)).toBeLessThan(3);
      const doubles: number[] = [];
      for (let d = 0; d <= 320; d += 2) doubles.push(trial(act, true, d, true));
      expect(doubles.some((hp) => hp === 3)).toBe(true);
      expect(doubles.filter((hp) => hp === 3).length * 2 / actSpeed(act)).toBeGreaterThan(0.25);
    }
  );

  test("구멍에 빠지면 체력이 정확히 1칸 줄고 건너편에서 이어 달리며 내려서기 전에는 다시 다치지 않는다", () => {
    const gap = gapAt(0, 900, true);
    const g = engineAt(0, { hazards: [gap] });
    const events: string[] = [];
    let landedBeyond = false;
    for (let i = 0; i < 6 / STEP; i++) {
      g.step();
      for (const e of g.drainEvents()) if (e.type === "damage") events.push(e.cause);
      if (g.bouncing) expect(g.invulnerable).toBe(true);
      if (g.dist > gap.x + gap.w && g.y === 0 && g.phase === "running") landedBeyond = true;
    }
    expect(events).toEqual(["gap"]);
    expect(g.hp).toBe(2);
    expect(landedBeyond).toBe(true);
    expect(g.phase).toBe("running");
  });

  test("체력이 1일 때 구멍에 빠지면 쓰러진다", () => {
    const g = engineAt(0, { hazards: [gapAt(0, 900)] });
    g.hp = 1;
    run(g, 8);
    expect(g.phase === "dying" || g.phase === "ended").toBe(true);
    expect(g.hp).toBe(0);
  });
});

describe("장애물과 체력", () => {
  test("장애물에 닿으면 체력이 정확히 1칸 줄고 같은 장애물에서 이어서 다치지 않는다", () => {
    const g = engineAt(0, { hazards: [obstacleAt(0, 900)] });
    run(g, 6);
    expect(g.hp).toBe(2);
  });

  test("다친 뒤 1초 동안은 다시 다치지 않는다", () => {
    const g = engineAt(0, { hazards: [obstacleAt(0, 900), obstacleAt(0, 1000)] });
    run(g, 6);
    expect(g.hp).toBe(2);
    const g2 = engineAt(0, { hazards: [obstacleAt(0, 900), obstacleAt(0, 1200)] });
    run(g2, 8);
    expect(g2.hp).toBe(1);
  });

  test("부딪혀도 느려지거나 멈추지 않는다", () => {
    const g = engineAt(0, { hazards: [obstacleAt(0, 900)] });
    const v = g.speed;
    run(g, 6);
    expect(g.dist - actStart(0)).toBeCloseTo(v * 6, 0);
  });

  test("아무것도 누르지 않으면 1막에서 게임 오버가 되고 1막 새드엔딩이 나온다", () => {
    const g = new Engine({ seed: 11 });
    while (g.phase !== "ended" && g.t < 60) g.step();
    expect(g.phase).toBe("ended");
    expect(g.result?.ending).toBe("sad-1");
    expect(g.result?.arrived).toBe(false);
    expect(g.act).toBe(0);
  });

  test("막을 통과하면 체력이 1칸 회복되고 3칸을 넘지 않는다", () => {
    const g = engineAt(0);
    g.hp = 1;
    g.dist = actStart(1) - 5;
    run(g, 0.2);
    expect(g.act).toBe(1);
    expect(g.hp).toBe(2);
    g.dist = actStart(2) - 5;
    run(g, 0.2);
    expect(g.hp).toBe(3);
    g.dist = actStart(3) - 5;
    run(g, 0.2);
    expect(g.hp).toBe(3);
  });
});

describe("아이템", () => {
  const item = (act: number, kind: "tonic" | "bus" | "subway", x: number) => ({
    kind,
    act,
    x,
  });

  test("자양강장제는 3초 동안 1.7배로 달리고 점프는 계속할 수 있다", () => {
    const g = engineAt(0, { items: [item(0, "tonic", 600)] });
    g.dist = 560;
    g.y = 30;
    g.vy = 100;
    g.jump();
    run(g, 0.1);
    expect(g.effect?.kind).toBe("tonic");
    expect(g.speed).toBeCloseTo(actSpeed(0) * TONIC.multiplier, 5);
    expect(g.jumps).toBe(2);
    const from = g.dist;
    run(g, 2.9);
    expect(g.dist - from).toBeCloseTo(actSpeed(0) * TONIC.multiplier * 2.9, 0);
    run(g, 0.3);
    expect(g.effect).toBeNull();
    expect(g.speed).toBe(actSpeed(0));
  });

  test("통근버스와 지하철은 4초 동안 2.5배로 타고 가며 점프 입력은 무시한다", () => {
    for (const kind of ["bus", "subway"] as const) {
      const g = engineAt(1, { items: [item(1, kind, actStart(1) + 600)] });
      g.dist = actStart(1) + 570;
      g.y = 30;
      g.vy = 100;
      run(g, 0.1);
      expect(g.riding).toBe(true);
      expect(g.speed).toBeCloseTo(actSpeed(1) * RIDE.multiplier, 5);
      g.jump();
      expect(g.y).toBe(0);
      expect(g.vy).toBe(0);
      const from = g.dist;
      run(g, 3.8);
      expect(g.dist - from).toBeCloseTo(actSpeed(1) * RIDE.multiplier * 3.8, 0);
      run(g, 0.3);
      expect(g.riding).toBe(false);
    }
  });

  test("효과 중과 끝난 뒤 1초 동안은 구멍에 빠지거나 다치지 않는다", () => {
    const g = engineAt(0, {
      items: [item(0, "bus", 600)],
      hazards: [gapAt(0, 800), obstacleAt(0, 1100), gapAt(0, 1500)],
    });
    g.dist = 570;
    g.y = 30;
    g.vy = 100;
    run(g, 5);
    expect(g.hp).toBe(3);
    expect(g.effect).toBeNull();
    expect(g.grace).toBeGreaterThan(0);
  });

  test("효과 중에 지나친 동전은 높이와 관계없이 모두 점수에 들어간다", () => {
    const coins = Array.from({ length: 10 }, (_v, i) => ({
      x: 800 + i * 120,
      y: i % 2 ? 100 : 26,
    }));
    const g = engineAt(0, { items: [item(0, "bus", 600)], coins });
    g.dist = 570;
    g.y = 30;
    g.vy = 100;
    run(g, 4.1);
    expect(g.coins).toBe(10);
  });

  test("효과가 남아 있는 동안에는 상사의 공격이 시작되지 않는다", () => {
    const attack: AttackPlan = {
      act: 0,
      x: 900,
      duration: 8,
      hints: [],
      shots: [{ offset: 1.5, kind: "call", height: "low" }],
    };
    const g = engineAt(0, { items: [item(0, "bus", 600)], attacks: [attack] });
    g.dist = 570;
    g.y = 30;
    g.vy = 100;
    run(g, 0.5);
    expect(g.effect).not.toBeNull();
    expect(g.attack).toBeNull();
    run(g, 5);
    expect(g.attack).not.toBeNull();
  });
});

describe("상사의 공격", () => {
  const plan = (shots: AttackPlan["shots"]): AttackPlan => ({
    act: 2,
    x: actStart(2) + 100,
    duration: 12,
    hints: [{ offset: 0.1, text: "안내" }],
    shots,
  });

  const play = (shots: AttackPlan["shots"], jumpAt: number[], viewW = 640) => {
    const g = engineAt(2, { attacks: [plan(shots)] }, viewW);
    g.dist = actStart(2) + 90;
    const damage: string[] = [];
    while (g.phase === "running" && (!g.attack || g.attack.t < 9)) {
      if (g.attack && jumpAt.some((a) => Math.abs(a - g.attack!.t) < STEP / 2)) g.jump();
      g.step();
      for (const e of g.drainEvents()) if (e.type === "damage") damage.push(e.cause);
      if (g.t > 30) break;
    }
    return { g, damage };
  };

  const beat = (n: number) => ({ offset: 1.5 + n * 1.4, kind: "call" as const, height: "low" as const });

  test("시작 1.5초 뒤에 첫 탄이 나가고, 안내가 먼저 나온다", () => {
    const g = engineAt(2, { attacks: [plan([beat(0)])] });
    g.dist = actStart(2) + 90;
    const seen: string[] = [];
    for (let i = 0; i < 1.4 / STEP; i++) {
      g.step();
      for (const e of g.drainEvents()) if (e.type === "hint") seen.push(e.text);
    }
    expect(seen).toEqual(["안내"]);
    expect(g.attack?.shots).toHaveLength(0);
    run(g, 0.3);
    expect(g.attack?.shots).toHaveLength(1);
  });

  test("박자에 맞춰 점프하면 전화에 맞지 않고, 뛰지 않으면 맞는다", () => {
    const shots = [beat(0), beat(1), beat(2)];
    const times = shots.map((s) => s.offset + 1.5 - 0.36);
    expect(play(shots, times).damage).toEqual([]);
    expect(play(shots, []).damage).toEqual(["shot", "shot", "shot"].slice(0, 3));
  });

  test("가로 폭이 350인 화면에서도 탄이 나타나서 닿기까지 1.2초 이상 걸린다", () => {
    const g = engineAt(2, { attacks: [plan([beat(0)])] }, 350);
    g.dist = actStart(2) + 90;
    let arrivedAt = 0;
    let bornAt = 0;
    while (g.phase === "running" && g.t < 20) {
      g.step();
      const s = g.attack?.shots[0];
      if (s && !bornAt) bornAt = g.t;
      if (s && !arrivedAt && g.shotScreenX(s) <= g.playerX + 22) arrivedAt = g.t;
    }
    expect(arrivedAt - bornAt).toBeGreaterThanOrEqual(1.2);
  });

  test("높은 말풍선은 뛰지 않으면 그대로 지나가고 뛰면 맞는다", () => {
    const high = [{ offset: 1.5, kind: "talk" as const, height: "high" as const }];
    expect(play(high, []).damage).toEqual([]);
    expect(play(high, [1.5 + 1.5 - 0.1]).damage).toEqual(["shot"]);
  });

  test("낮은 말풍선은 뛰지 않으면 맞는다", () => {
    const low = [{ offset: 1.5, kind: "talk" as const, height: "low" as const }];
    expect(play(low, []).damage).toEqual(["shot"]);
  });

  test("한 탄에는 한 번만 맞는다", () => {
    const { damage } = play([beat(0)], []);
    expect(damage).toHaveLength(1);
  });
});

describe("한 판의 흐름", () => {
  test("완벽하게 달리면 어떤 길이든 한 번도 다치지 않고 집에 도착한다", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = new Engine({ seed: seed * 104729 });
      const { damage } = runWithBot(g);
      expect(damage, `seed ${seed}`).toEqual([]);
      expect(g.result?.arrived, `seed ${seed}`).toBe(true);
      expect(g.result?.hp).toBe(3);
    }
  });

  test("가로 폭이 가장 좁은 화면에서도 완벽하게 달리면 한 번도 다치지 않는다", () => {
    for (let seed = 1; seed <= 15; seed++) {
      const g = new Engine({ seed: seed * 31 + 5, viewW: 350 });
      expect(runWithBot(g).damage).toEqual([]);
      expect(g.result?.arrived).toBe(true);
    }
  });

  test("아이템을 먹지 않고 끝까지 달린 한 판은 2분 45초에서 3분 5초 사이에 끝난다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = new Engine({ seed: seed * 977 });
      const { seconds } = runWithBot(g);
      expect(seconds).toBeGreaterThanOrEqual(165);
      expect(seconds).toBeLessThanOrEqual(185);
    }
  });

  test("아이템을 모두 먹어도 다치지 않고, 그만큼 더 빨리 도착한다", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = new Engine({ seed: seed * 613 });
      const { damage, seconds } = runWithBot(g, { collectItems: true });
      expect(damage, `seed ${seed}`).toEqual([]);
      expect(g.result?.arrived).toBe(true);
      expect(seconds).toBeGreaterThanOrEqual(145);
      expect(seconds).toBeLessThanOrEqual(168);
    }
  });

  test("네 막이 정해진 순서로 이어지고 막이 바뀔 때 멈추지 않는다", () => {
    const g = new Engine({ seed: 3 });
    const bot = createBot();
    const acts: number[] = [];
    let last = 0;
    let longestStall = 0;
    let lastMove = g.dist;
    let stallStart = g.t;
    while (g.phase !== "ended" && g.t < 250) {
      bot(g);
      g.step();
      for (const e of g.drainEvents()) if (e.type === "act") acts.push(e.act);
      if (g.dist !== lastMove) {
        longestStall = Math.max(longestStall, g.t - stallStart);
        stallStart = g.t;
        lastMove = g.dist;
      }
      last = g.t;
    }
    expect(acts).toEqual([0, 1, 2, 3]);
    expect(longestStall).toBeLessThan(STEP * 2);
    expect(last).toBeGreaterThan(165);
  });
});

describe("점수와 기록", () => {
  test("점수 = 달린 거리/10 + 동전 20점 + 집 도착 2000점 + 남은 체력 500점", () => {
    const g = new Engine({ seed: 21 });
    runWithBot(g);
    const r = g.result!;
    const expected =
      Math.floor(TOTAL_DISTANCE / 10) + r.coins * COIN_VALUE + ARRIVAL_BONUS + r.hp * HP_BONUS;
    expect(r.score).toBe(expected);
    expect(TOTAL_DISTANCE / 10).toBeGreaterThan(3600);
    expect(TOTAL_DISTANCE / 10).toBeLessThan(3720);
  });

  test("쓰러지면 도착 보너스 없이 거리와 동전만 점수가 된다", () => {
    const g = new Engine({ seed: 5 });
    while (g.phase !== "ended") g.step();
    expect(g.result!.score).toBe(Math.floor(g.dist / 10) + g.coins * COIN_VALUE);
  });
});

describe("화면 주사율", () => {
  test("60Hz든 120Hz든 144Hz든 같은 시간이 지나면 같은 곳에 있다", () => {
    const at = (hz: number) => {
      const g = new Engine({ seed: 2, level: emptyLevel() });
      for (let i = 0; i < hz * 5; i++) g.advance(1 / hz);
      return g;
    };
    const a = at(60);
    const b = at(120);
    const c = at(144);
    expect(Math.abs(a.dist - b.dist)).toBeLessThan(actSpeed(0) * STEP * 2);
    expect(Math.abs(a.dist - c.dist)).toBeLessThan(actSpeed(0) * STEP * 2);
  });

  test("주사율이 달라도 점프 높이와 시간이 같다", () => {
    const apex = (hz: number) => {
      const g = new Engine({ seed: 2, level: emptyLevel() });
      g.jump();
      let top = 0;
      let air = 0;
      for (let n = 1; n <= hz * 2; n++) {
        g.advance(1 / hz);
        top = Math.max(top, g.y);
        if (g.y === 0 && top > 0 && air === 0) air = n / hz;
      }
      return { top, air };
    };
    const a = apex(60);
    const b = apex(144);
    expect(Math.abs(a.top - b.top)).toBeLessThan(1);
    expect(Math.abs(a.air - b.air)).toBeLessThan(0.03);
  });

  test("탭이 멈췄다 돌아와 한 프레임이 아주 길어도 한꺼번에 달려가지 않는다", () => {
    const g = new Engine({ seed: 2, level: emptyLevel() });
    g.advance(30);
    expect(g.t).toBeLessThanOrEqual(0.11);
  });
});
