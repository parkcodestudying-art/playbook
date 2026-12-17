import { describe, expect, test } from "vitest";

import {
  ACTS,
  BASE_SPEED,
  GAP_NARROW,
  GAP_WIDE,
  actEnd,
  actSpeed,
  actStart,
} from "@/lib/game/config";
import { buildLevel, itemZoneLength } from "@/lib/game/level";

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 1);

const hazardsOf = (level: ReturnType<typeof buildLevel>, act: number) =>
  level.hazards.filter((h) => h.act === act);

describe("buildLevel: 막별 구성", () => {
  test("구멍과 장애물의 개수가 막마다 정해진 범위에 든다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      const counts = ACTS.map((_a, i) => {
        const hs = hazardsOf(level, i);
        return { all: hs.length, gaps: hs.filter((h) => h.type === "gap").length };
      });
      expect(counts[0].all).toBe(7);
      expect(counts[0].gaps).toBeGreaterThanOrEqual(2);
      expect(counts[0].gaps).toBeLessThanOrEqual(3);
      expect(counts[1].all).toBe(9);
      expect(counts[1].gaps).toBeGreaterThanOrEqual(3);
      expect(counts[1].gaps).toBeLessThanOrEqual(4);
      expect(counts[2]).toEqual({ all: 10, gaps: 4 });
      expect(counts[3]).toEqual({ all: 11, gaps: 4 });
    }
  });

  test("1막에는 좁은 구멍만, 2막부터는 넓은 구멍이 섞이고 폭은 속도에 비례한다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      expect(hazardsOf(level, 0).some((h) => h.wide)).toBe(false);
      for (let act = 1; act < ACTS.length; act++) {
        const gaps = hazardsOf(level, act).filter((h) => h.type === "gap");
        expect(gaps.some((h) => h.wide)).toBe(true);
        expect(gaps.some((h) => !h.wide)).toBe(true);
        for (const g of gaps) {
          const base = g.wide ? GAP_WIDE : GAP_NARROW;
          expect(g.w).toBeCloseTo(base * ACTS[act].speed, 5);
        }
      }
    }
  });

  test("막마다 장애물 두 종류만 나온다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      ACTS.forEach((def, act) => {
        for (const h of hazardsOf(level, act).filter((x) => x.type === "obstacle")) {
          expect(def.obstacles).toContain(h.kind);
        }
      });
    }
  });

  test("판마다 구멍과 장애물의 순서는 달라지지만 아이템 자리는 같다", () => {
    const a = buildLevel(1);
    const b = buildLevel(2);
    const seq = (l: typeof a) =>
      l.hazards.map((h) => (h.type === "gap" ? (h.wide ? "W" : "g") : h.kind)).join();
    expect(seq(a)).not.toBe(seq(b));
    expect(buildLevel(1).hazards).toEqual(a.hazards);
    expect(b.items).toEqual(a.items);
  });

  test("질주 아이템은 막마다 하나씩이고 통근버스, 자양강장제, 통근버스, 자양강장제 순서다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      ACTS.forEach((_d, act) => {
        expect(level.items.filter((i) => i.act === act)).toHaveLength(1);
      });
      expect(level.items.map((i) => i.kind)).toEqual(["bus", "tonic", "bus", "tonic"]);
    }
  });
});

describe("buildLevel: 공정함", () => {
  test("각 막이 시작하고 3초(1막) 또는 2초(2막부터)는 구멍과 장애물이 없다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      ACTS.forEach((_d, act) => {
        const first = Math.min(...hazardsOf(level, act).map((h) => h.x));
        const clear = act === 0 ? 3 : 2;
        expect(first - actStart(act)).toBeGreaterThanOrEqual(clear * actSpeed(act));
      });
    }
  });

  test("아이템 효과가 끝나는 자리와 그 뒤 1초 동안에는 구멍이 없고, 효과는 보스가 나오기 전에 끝난다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      for (const item of level.items) {
        const v = actSpeed(item.act);
        const zone = itemZoneLength(item.kind) * v;
        // 줍는 자리는 ±0.25초(구간 길이 단위) 흔들린다.
        const endLo = item.x + zone - 0.45 * v;
        const endHi = item.x + zone + 1.85 * v;
        for (const h of level.hazards) {
          const hi = h.x + h.w;
          expect(hi < endLo || h.x > endHi).toBe(true);
        }
        expect(item.x + zone + 1.5 * v).toBeLessThan(actEnd(item.act));
      }
    }
  });

  test("효과 구간 밖에서 이어지는 두 위험 사이에는 점프를 마칠 시간이 있다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      const hs = level.hazards;
      for (let i = 1; i < hs.length; i++) {
        const v = actSpeed(hs[i].act);
        const gapTime = (hs[i].x - (hs[i - 1].x + hs[i - 1].w)) / v;
        const between = level.items.some(
          (it) => it.x > hs[i - 1].x && it.x < hs[i].x
        );
        if (hs[i].act !== hs[i - 1].act || between) continue;
        expect(gapTime).toBeGreaterThanOrEqual(1.0);
      }
    }
  });

  test("넓은 구멍은 이어서 나오지 않고, 구멍끼리도 바로 붙지 않는다", () => {
    for (const seed of SEEDS) {
      const hs = buildLevel(seed).hazards;
      for (let i = 1; i < hs.length; i++) {
        if (hs[i].act !== hs[i - 1].act) continue;
        expect(hs[i].type === "gap" && hs[i - 1].type === "gap").toBe(false);
      }
    }
  });

  test("동전은 한 판에 약 160개이고 구멍 위에는 뛰어야 할 궤적을 따라 놓인다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      expect(level.coins.length).toBeGreaterThanOrEqual(145);
      expect(level.coins.length).toBeLessThanOrEqual(185);
      for (const g of level.hazards.filter((h) => h.type === "gap")) {
        const above = level.coins.filter(
          (c) => c.x > g.x - 40 && c.x < g.x + g.w + 40 && c.y > 30
        );
        expect(above.length).toBeGreaterThanOrEqual(g.wide ? 8 : 5);
      }
    }
  });

  test("마지막 구멍이나 장애물은 보스가 나오기 2초 전에 끝난다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      ACTS.forEach((_d, act) => {
        const last = Math.max(...hazardsOf(level, act).map((h) => h.x + h.w));
        expect((actEnd(act) - last) / actSpeed(act)).toBeGreaterThanOrEqual(2);
      });
    }
  });

  test("모든 것이 자기 막의 달리는 구간 안에 있고 거리는 BASE_SPEED 단위다", () => {
    const level = buildLevel(9);
    for (const h of level.hazards) {
      expect(h.x).toBeGreaterThanOrEqual(actStart(h.act));
      expect(h.x + h.w).toBeLessThan(actEnd(h.act));
    }
    for (const c of level.coins) expect(c.x).toBeLessThan(actEnd(3));
    expect(BASE_SPEED).toBe(190);
  });
});
