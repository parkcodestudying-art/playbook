import { describe, expect, test } from "vitest";

import {
  ACTS,
  BASE_SPEED,
  GAP_NARROW,
  GAP_WIDE,
  actAt,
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
      expect(counts[0]).toEqual({ all: 8, gaps: 3 });
      expect(counts[1].all).toBe(13);
      expect(counts[1].gaps).toBeGreaterThanOrEqual(4);
      expect(counts[1].gaps).toBeLessThanOrEqual(5);
      expect(counts[2]).toEqual({ all: 15, gaps: 5 });
      expect(counts[3]).toEqual({ all: 14, gaps: 5 });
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

  test("판마다 구멍과 장애물의 순서는 달라지지만 아이템과 공격 자리는 같다", () => {
    const a = buildLevel(1);
    const b = buildLevel(2);
    const seq = (l: typeof a) =>
      l.hazards.map((h) => (h.type === "gap" ? (h.wide ? "W" : "g") : h.kind)).join();
    expect(seq(a)).not.toBe(seq(b));
    expect(buildLevel(1).hazards).toEqual(a.hazards);
    expect(b.items).toEqual(a.items);
    expect(b.attacks).toEqual(a.attacks);
  });

  test("아이템은 막마다 정해진 종류가 나온다", () => {
    const level = buildLevel(5);
    const kinds = (act: number) =>
      level.items.filter((i) => i.act === act).map((i) => i.kind).sort();
    expect(kinds(0)).toEqual(["bus", "tonic"]);
    expect(kinds(1)).toEqual(["subway"]);
    expect(kinds(2)).toEqual(["bus"]);
    expect(kinds(3)).toEqual(["tonic"]);
  });

  test("상사의 공격은 1막 전화 3, 2막 카톡 4, 3막 전화 3, 4막 전화 3 뒤 카톡 4이고 첫 카톡은 낮다", () => {
    const level = buildLevel(3);
    const shape = (act: number) =>
      level.attacks
        .filter((a) => a.act === act)
        .flatMap((a) => a.shots.map((s) => `${s.kind}:${s.height}`));
    expect(shape(0)).toEqual(["call:low", "call:low", "call:low"]);
    expect(shape(1)).toHaveLength(4);
    expect(shape(1).every((s) => s.startsWith("talk"))).toBe(true);
    expect(shape(1)[0]).toBe("talk:low");
    expect(shape(1)).toContain("talk:high");
    expect(shape(2)).toEqual(["call:low", "call:low", "call:low"]);
    expect(shape(3).filter((s) => s.startsWith("call"))).toHaveLength(3);
    const talks = shape(3).filter((s) => s.startsWith("talk"));
    expect(talks).toHaveLength(4);
    expect(talks[0]).toBe("talk:low");
    expect(talks).toContain("talk:high");
  });

  test("탄 사이의 간격은 1막 1.6초에서 4막 1.3초로 줄어든다", () => {
    const level = buildLevel(3);
    const gapOf = (act: number) => {
      const shots = level.attacks.find((a) => a.act === act)!.shots;
      return shots[1].offset - shots[0].offset;
    };
    expect(gapOf(0)).toBeCloseTo(1.6, 5);
    expect(gapOf(1)).toBeCloseTo(1.5, 5);
    expect(gapOf(2)).toBeCloseTo(1.4, 5);
    expect(gapOf(3)).toBeCloseTo(1.3, 5);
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

  test("공격이 진행되는 동안에는 구멍, 장애물, 아이템이 길 위에 없다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      for (const attack of level.attacks) {
        const from = attack.x;
        const to = attack.x + attack.duration * actSpeed(attack.act);
        for (const h of level.hazards) {
          expect(h.x + h.w < from || h.x > to).toBe(true);
        }
        for (const i of level.items) expect(i.x < from || i.x > to).toBe(true);
      }
    }
  });

  test("아이템 효과가 끝나는 자리와 그 뒤 1초 동안에는 구멍이 없고, 공격은 그 뒤에 시작한다", () => {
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
        for (const a of level.attacks) {
          expect(a.x >= item.x + zone + 1.5 * v || a.x + a.duration * v < item.x).toBe(true);
        }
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

  test("동전은 한 판에 약 240개이고 구멍 위에는 뛰어야 할 궤적을 따라 놓인다", () => {
    for (const seed of SEEDS) {
      const level = buildLevel(seed);
      expect(level.coins.length).toBeGreaterThanOrEqual(215);
      expect(level.coins.length).toBeLessThanOrEqual(265);
      for (const g of level.hazards.filter((h) => h.type === "gap")) {
        const above = level.coins.filter(
          (c) => c.x > g.x - 40 && c.x < g.x + g.w + 40 && c.y > 30
        );
        expect(above.length).toBeGreaterThanOrEqual(g.wide ? 8 : 5);
      }
    }
  });

  test("모든 것이 막 안에 있고 거리는 BASE_SPEED 단위다", () => {
    const level = buildLevel(9);
    for (const h of level.hazards) expect(actAt(h.x)).toBe(h.act);
    expect(BASE_SPEED).toBe(190);
  });
});
