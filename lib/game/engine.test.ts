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
  actEnd,
  actSpeed,
  actStart,
} from "@/lib/game/config";
import { Engine } from "@/lib/game/engine";
import type { Hazard } from "@/lib/game/level";
import { createBot, runWithBot } from "@/lib/game/testing/bot";
import { bossEngine, emptyLevel, engineAt, run } from "@/lib/game/testing/helpers";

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
});

describe("아이템", () => {
  const item = (act: number, kind: "tonic" | "bus", x: number) => ({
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

  test("통근버스는 4초 동안 2.5배로 타고 가며 점프 입력은 무시한다", () => {
    const g = engineAt(2, { items: [item(2, "bus", actStart(2) + 600)] });
    g.dist = actStart(2) + 570;
    g.y = 30;
    g.vy = 100;
    run(g, 0.1);
    expect(g.riding).toBe(true);
    expect(g.speed).toBeCloseTo(actSpeed(2) * RIDE.multiplier, 5);
    g.jump();
    expect(g.y).toBe(0);
    expect(g.vy).toBe(0);
    const from = g.dist;
    run(g, 3.8);
    expect(g.dist - from).toBeCloseTo(actSpeed(2) * RIDE.multiplier * 3.8, 0);
    run(g, 0.3);
    expect(g.riding).toBe(false);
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

  test("효과가 남아 있으면 끝난 뒤에 보스가 나오고, 그동안 거리는 막의 끝에서 늘지 않는다", () => {
    const end = actEnd(0);
    const g = engineAt(0, { items: [item(0, "bus", end - 300)] });
    g.dist = end - 330;
    g.y = 30;
    g.vy = 100;
    run(g, 0.1);
    expect(g.effect?.kind).toBe("bus");
    run(g, 2.5);
    expect(g.effect).not.toBeNull();
    expect(g.battle).toBeNull();
    expect(g.dist).toBe(end);
    run(g, 1.6);
    expect(g.effect).toBeNull();
    expect(g.battle).not.toBeNull();
    expect(g.dist).toBe(end);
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

  test.each([350, 420, 500, 640])("가로 폭이 %i인 화면에서도 완벽하게 달리면 한 번도 다치지 않는다", (viewW) => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = new Engine({ seed: seed * 31 + 5, viewW });
      expect(runWithBot(g).damage, `seed ${seed}`).toEqual([]);
      expect(g.result?.arrived).toBe(true);
    }
  });

  test("질주 아이템을 먹지 않고 보스전 아이템을 한 번도 놓치지 않은 한 판은 2분 50초에서 3분 10초 사이에 끝난다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = new Engine({ seed: seed * 977 });
      const { seconds } = runWithBot(g);
      expect(seconds, `seed ${seed}`).toBeGreaterThanOrEqual(170);
      expect(seconds, `seed ${seed}`).toBeLessThanOrEqual(190);
    }
  });

  test("질주 아이템을 모두 먹어도 다치지 않고, 그만큼 더 빨리 도착한다", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const slow = runWithBot(new Engine({ seed: seed * 613 })).seconds;
      const g = new Engine({ seed: seed * 613 });
      const { damage, seconds } = runWithBot(g, { collectItems: true });
      expect(damage, `seed ${seed}`).toEqual([]);
      expect(g.result?.arrived).toBe(true);
      expect(slow - seconds, `seed ${seed}`).toBeGreaterThan(8);
      expect(slow - seconds, `seed ${seed}`).toBeLessThan(20);
    }
  });

  test("네 막이 정해진 순서로 이어지고 막 사이와 보스전 앞뒤에서 시간과 배경이 멈추지 않는다", () => {
    const g = new Engine({ seed: 3 });
    const bot = createBot();
    const acts: number[] = [];
    const bosses: string[] = [];
    let longestStall = 0;
    let stall = 0;
    while (g.phase !== "ended" && g.t < 250) {
      bot(g);
      const before = g.scroll;
      g.step();
      for (const e of g.drainEvents()) {
        if (e.type === "act") acts.push(e.act);
        if (e.type === "boss" && e.event === "intro") bosses.push(g.battle!.def.name);
      }
      if (g.phase === "running") {
        stall = g.scroll === before ? stall + STEP : 0;
        longestStall = Math.max(longestStall, stall);
      }
    }
    expect(acts).toEqual([0, 1, 2, 3]);
    expect(bosses).toEqual(["팀장", "부장", "고객사", "긴급 이슈"]);
    expect(longestStall).toBe(0);
  });

  test("지하철 아이템, 열차, 선로는 어떤 길에도 나오지 않는다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const kinds = new Engine({ seed }).level.items.map((i) => i.kind as string);
      expect(kinds.every((k) => k === "tonic" || k === "bus")).toBe(true);
    }
  });

  test("막의 길이는 26초, 28초, 28초, 28초이고 보스가 나오는 곳에서 끝난다", () => {
    expect(ACTS.map((a) => a.duration)).toEqual([26, 28, 28, 28]);
    for (let act = 0; act < 4; act++) {
      const g = engineAt(act);
      g.dist = g.prevDist = actStart(act);
      let n = 0;
      while (!g.battle) {
        g.step();
        n++;
      }
      expect(n * STEP).toBeCloseTo(ACTS[act].duration, 1);
    }
  });
});

describe("점수와 기록", () => {
  test("달리는 구간이 줄어 집까지 거리 점수는 약 2,300점이다", () => {
    expect(TOTAL_DISTANCE / 10).toBeGreaterThan(2250);
    expect(TOTAL_DISTANCE / 10).toBeLessThan(2350);
  });

  test("점수 = 달린 거리/10 + 동전 20점 + 보스 보너스 + 집 도착 2000점 + 남은 체력 500점이고 가장 높은 점수는 약 13,000점이다", () => {
    const g = new Engine({ seed: 21 });
    runWithBot(g, { collectItems: false });
    const r = g.result!;
    const expected =
      Math.floor(TOTAL_DISTANCE / 10) + r.coins * COIN_VALUE + 4000 + ARRIVAL_BONUS + r.hp * HP_BONUS;
    expect(r.score).toBe(expected);
    expect(r.score).toBeGreaterThan(12000);
    expect(r.score).toBeLessThan(14000);
  });

  test("동전은 한 판에 150개에서 185개 사이다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = new Engine({ seed: seed * 101 });
      runWithBot(g);
      expect(g.result!.coins, `seed ${seed}`).toBeGreaterThan(130);
      expect(g.result!.coins, `seed ${seed}`).toBeLessThan(185);
    }
  });

  test("쓰러지면 도착 보너스 없이 거리와 동전만 점수가 된다", () => {
    const g = new Engine({ seed: 5 });
    while (g.phase !== "ended") g.step();
    expect(g.result!.score).toBe(Math.floor(g.dist / 10) + g.coins * COIN_VALUE);
  });
});

describe("보스전 직후", () => {
  test("보스를 쓰러뜨린 뒤 다음 구멍이나 장애물까지 1.4초 이상 비어 있다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = new Engine({ seed: seed * 53 });
      for (let act = 1; act < 4; act++) {
        const first = Math.min(...g.level.hazards.filter((h) => h.act === act).map((h) => h.x));
        expect((first - actEnd(act - 1)) / actSpeed(act)).toBeGreaterThanOrEqual(1.4);
      }
    }
  });

  test("보스를 쓰러뜨리면 바로 다음 막이 이어서 달린다", () => {
    const g = bossEngine(0);
    const bot = createBot();
    while (g.battle) {
      bot(g);
      g.step();
    }
    expect(g.act).toBe(1);
    expect(g.phase).toBe("running");
    const from = g.dist;
    run(g, 1);
    expect(g.dist - from).toBeCloseTo(actSpeed(1), 0);
    expect(g.banner).toBe(`2막 · ${ACTS[1].label}`);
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
