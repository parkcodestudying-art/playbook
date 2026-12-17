import { describe, expect, test } from "vitest";

import {
  ACTS,
  BOSS_BONUS,
  MAX_HP,
  SHOT_FLIGHT,
  STEP,
  TOTAL_DISTANCE,
  actEnd,
  actSpeed,
} from "@/lib/game/config";
import { BOSSES, BOSS_HP, HIGH_ITEM, LOW_ITEM } from "@/lib/game/boss";
import { Engine } from "@/lib/game/engine";
import { createBot } from "@/lib/game/testing/bot";
import { Recorder, bossEngine, engineAt, run, stepUntil } from "@/lib/game/testing/helpers";

/** 봇이 한 보스를 쓰러뜨릴 때까지 진행한다. 보스가 끝나면 멈춘다. */
function fight(
  act: number,
  viewW = 640,
  options: Parameters<typeof createBot>[0] = {}
) {
  const g = bossEngine(act, viewW);
  const rec = new Recorder(g);
  const bot = createBot(options);
  const start = g.t;
  while (g.battle && g.phase === "running" && g.t - start < 120) {
    bot(g);
    rec.step();
  }
  return { g, rec, seconds: g.t - start };
}

describe("보스 넷", () => {
  test("1막부터 4막까지 팀장, 부장, 고객사, 긴급 이슈 순서이고 공격과 아이템이 정해진 대로다", () => {
    expect(BOSSES.map((b) => b.name)).toEqual(["팀장", "부장", "고객사", "긴급 이슈"]);
    expect(BOSSES.map((b) => b.shot)).toEqual(["call", "talk", "paper", "alert"]);
    expect(BOSSES.map((b) => b.weapon)).toEqual(["report", "leave", "contract", "hotfix"]);
    expect(BOSSES.map((b) => b.beat)).toEqual([1.3, 1.25, 1.3, 1.2]);
    expect(BOSSES.map((b) => b.waves)).toEqual([
      ["L", "LL", "LL"],
      ["LH", "HL", "LH"],
      ["P", "LP", "PP"],
      ["LH", "PH", "LPH"],
    ]);
    expect(BOSSES.map((b) => b.items)).toEqual([
      ["low", "low", "low"],
      ["low", "low", "low"],
      ["low", "high", "low"],
      ["low", "high", "high"],
    ]);
    expect(BOSS_HP).toBe(3);
  });

  test("막의 달리는 구간이 끝나면 그 막의 보스가 나타난다", () => {
    ACTS.forEach((_a, act) => {
      const g = engineAt(act);
      g.dist = g.prevDist = actEnd(act) - 3;
      run(g, 1);
      expect(g.battle, `${act}막`).not.toBeNull();
      expect(g.battle!.def.name).toBe(BOSSES[act].name);
      expect(g.act).toBe(act);
    });
  });

  test("등장하면 보스의 이름과 피하는 법이 먼저 보이고, 첫 공격은 1.5초 뒤에 나온다", () => {
    for (let act = 0; act < ACTS.length; act++) {
      const g = bossEngine(act);
      expect(g.banner).toBe(`${BOSSES[act].name} 등장!`);
      expect(g.hint).toBe(BOSSES[act].hint);
      expect(g.battle!.shots).toHaveLength(0);
      run(g, 1.45);
      expect(g.battle!.shots).toHaveLength(0);
      run(g, 0.2);
      expect(g.battle!.shots.length).toBeGreaterThan(0);
    }
  });

  test("보스전 동안에는 집까지의 진행 정도와 거리 점수가 늘지 않고 배경만 흐른다", () => {
    const g = bossEngine(0);
    const at = { dist: g.dist, progress: g.progress, score: g.score, scroll: g.scroll };
    g.hp = 99;
    run(g, 6);
    expect(g.dist).toBe(at.dist);
    expect(g.progress).toBe(at.progress);
    expect(g.score).toBe(at.score);
    expect(g.scroll).toBeGreaterThan(at.scroll + 100);
  });

  test("보스가 나온 뒤에는 구멍, 장애물, 동전, 질주 아이템이 아무 효과도 내지 않는다", () => {
    const end = actEnd(0);
    const g = engineAt(0, {
      hazards: [{ type: "obstacle", act: 0, x: end + 5, w: 40, h: 38, wide: false, kind: "cart" }],
      coins: [{ x: end, y: 26 }],
      items: [{ kind: "bus", act: 0, x: end + 3 }],
    });
    g.dist = g.prevDist = end - 1;
    run(g, 1.4);
    expect(g.battle?.stage).toBe("intro");
    expect(g.hp).toBe(MAX_HP);
    expect(g.coins).toBe(0);
    expect(g.effect).toBeNull();
  });
});

describe("보스전 아이템과 반격", () => {
  test("공격을 피하며 아이템을 먹으면 다른 입력 없이 보스에게 날아가 체력이 정확히 1칸 줄어든다", () => {
    const g = bossEngine(0);
    const rec = new Recorder(g);
    const bot = createBot();
    while (!g.battle!.thrown) {
      bot(g);
      rec.step();
    }
    expect(g.battle!.bossHp).toBe(BOSS_HP);
    while (g.battle!.thrown) {
      bot(g);
      rec.step();
    }
    expect(g.battle!.bossHp).toBe(BOSS_HP - 1);
    expect(g.battle!.bossHurt).toBeGreaterThan(0);
    run(g, 0.3);
    expect(g.battle!.bossHp).toBe(BOSS_HP - 1);
  });

  test("세 번 맞히면 보스가 쓰러지고 막을 통과하며 체력이 1칸 회복되고 3칸을 넘지 않는다", () => {
    for (const startHp of [1, 2, MAX_HP]) {
      const g = bossEngine(0);
      g.hp = startHp;
      const bot = createBot();
      while (g.battle) {
        bot(g);
        g.step();
      }
      expect(g.act).toBe(1);
      expect(g.hp).toBe(Math.min(MAX_HP, startHp + 1));
      expect(g.phase).toBe("running");
    }
  });

  test("세 번 맞히기 전에는 시간이 아무리 지나도 보스가 물러가지 않고 막도 넘어가지 않는다", () => {
    for (let act = 0; act < ACTS.length; act++) {
      const g = bossEngine(act);
      g.hp = 100000;
      run(g, 240);
      expect(g.battle, `${act}막`).not.toBeNull();
      expect(g.battle!.bossHp).toBe(BOSS_HP);
      expect(g.act).toBe(act);
      expect(g.phase).toBe("running");
    }
  });

  test("아이템을 놓치면 보스 체력은 그대로이고 같은 공격 묶음을 한 번 더 피한 뒤 아이템이 다시 나온다", () => {
    const g = bossEngine(0);
    const rec = new Recorder(g);
    const bot = createBot({ skipBossItems: 1 });
    const itemsSeen: number[] = [];
    const shotsAtItem: number[] = [];
    let item: unknown = null;
    while (itemsSeen.length < 2) {
      bot(g);
      rec.step();
      const now = g.battle!.item;
      if (now && now !== item) {
        itemsSeen.push(g.battle!.fight);
        shotsAtItem.push(g.battle!.shotsFired);
      }
      item = now;
    }
    expect(rec.boss("miss")).toBe(1);
    expect(g.battle!.bossHp).toBe(BOSS_HP);
    // 첫 묶음(전화 1개) 뒤 아이템이 한 번 나오고, 같은 묶음이 한 번 더 온 뒤 다시 나온다
    expect(shotsAtItem).toEqual([1, 2]);
    expect(rec.damage).toBe(0);
  });

  test("아이템을 놓친 것은 벌이 아니다: 체력이 줄지 않는다", () => {
    const { g } = fight(1, 640, { skipBossItems: 2 });
    expect(g.hp).toBe(MAX_HP);
  });

  test("연속 공격은 어느 순간에 뛰어도 점프 한 번으로는 모두 피하지 못하고, 더블 점프로는 피할 수 있다", () => {
    const trial = (lead: number, double: boolean, viewW: number) => {
      const g = bossEngine(2, viewW);
      g.hp = 100;
      const rec = new Recorder(g);
      stepUntil(g, () => g.battle!.shots.length >= 1);
      const first = g.battle!.shots[0];
      const second = first.born + 0.45;
      const hitAt = first.born + SHOT_FLIGHT;
      let pressed = false;
      let doubled = false;
      while (g.battle!.fight < second + SHOT_FLIGHT + 0.3) {
        if (!pressed && g.battle!.fight >= hitAt - lead) {
          g.jump();
          pressed = true;
        }
        if (double && pressed && !doubled && g.jumps === 1 && g.vy <= 0) {
          g.jump();
          doubled = true;
        }
        rec.step();
      }
      return rec.damage;
    };
    for (const viewW of [350, 640]) {
      let safeDouble = 0;
      for (let lead = 0; lead <= 1.0; lead += 0.01) {
        expect(trial(lead, false, viewW), `점프 한 번 ${lead.toFixed(2)} ${viewW}`).toBeGreaterThan(0);
        if (trial(lead, true, viewW) === 0) safeDouble++;
      }
      expect(safeDouble, `더블 점프 ${viewW}`).toBeGreaterThan(5);
    }
  });

  test("높은 아이템은 어느 순간에 뛰어도 점프 한 번으로는 닿지 않고, 더블 점프로는 닿는다", () => {
    expect(LOW_ITEM).toBe(86);
    expect(HIGH_ITEM).toBe(182);
    const trial = (lead: number, double: boolean, viewW: number) => {
      const g = bossEngine(2, viewW);
      g.hp = 100;
      g.battle!.bossHp = 2; // 두 번째 묶음: 높은 아이템
      const rec = new Recorder(g);
      stepUntil(g, () => g.battle!.item !== null);
      const arrive = g.battle!.item!.born + SHOT_FLIGHT;
      expect(g.battle!.item!.high).toBe(true);
      let pressed = false;
      let doubled = false;
      while (g.battle!.fight < arrive + 0.6) {
        if (!pressed && g.battle!.fight >= arrive - lead) {
          g.jump();
          pressed = true;
        }
        if (double && pressed && !doubled && g.jumps === 1 && g.vy <= 0) {
          g.jump();
          doubled = true;
        }
        rec.step();
      }
      return rec.boss("catch");
    };
    for (const viewW of [350, 640]) {
      let caught = 0;
      for (let lead = 0; lead <= 1.2; lead += 0.01) {
        expect(trial(lead, false, viewW), `점프 한 번 ${lead.toFixed(2)} ${viewW}`).toBe(0);
        caught += trial(lead, true, viewW);
      }
      expect(caught, `더블 점프 ${viewW}`).toBeGreaterThan(5);
    }
  });

  test("낮은 아이템은 점프 한 번으로 닿는다", () => {
    const g = bossEngine(0);
    const rec = new Recorder(g);
    stepUntil(g, () => g.battle!.item !== null);
    const arrive = g.battle!.item!.born + SHOT_FLIGHT;
    while (g.battle!.fight < arrive - 0.3) g.step();
    g.jump();
    while (g.battle!.fight < arrive + 0.6) rec.step();
    expect(rec.boss("catch")).toBe(1);
  });

  test("높은 공격은 뛰지 않으면 그대로 지나가고 뛰면 맞는다", () => {
    const trial = (jump: boolean) => {
      const g = bossEngine(1); // 부장: 낮음, 높음
      g.hp = 100;
      const rec = new Recorder(g);
      stepUntil(g, () => g.battle!.shots.length >= 2);
      const high = g.battle!.shots[1];
      expect(high.high).toBe(true);
      const hitAt = high.born + SHOT_FLIGHT;
      while (g.battle!.fight < hitAt - 0.15) rec.step();
      const before = rec.damage;
      if (jump) g.jump();
      while (g.battle!.fight < hitAt + 0.4) rec.step();
      return rec.damage - before;
    };
    expect(trial(false)).toBe(0);
    expect(trial(true)).toBe(1);
  });

  test("공격과 아이템은 화면에 나타난 뒤 주인공에게 닿기까지 1.2초 이상 걸린다", () => {
    for (const viewW of [350, 420, 500, 640]) {
      const g = bossEngine(3, viewW);
      const b = g.battle!;
      const o = { born: 0, high: false, hit: false, n: 0 };
      let t = 0;
      while (b.screenX(o, g.viewW, g.playerX, t) > g.playerX + 22) t += STEP;
      expect(t, `폭 ${viewW}`).toBeGreaterThanOrEqual(1.2);
      expect(b.screenX(o, g.viewW, g.playerX, 0)).toBeLessThan(g.viewW);
    }
  });
});

describe("보스를 모두 쓰러뜨리기", () => {
  test.each([0, 1, 2, 3])("%i막 보스는 가장 좁은 폭(350)과 가장 넓은 폭(640)에서 한 번도 다치지 않고 아이템을 모두 먹어 쓰러뜨릴 수 있다", (act) => {
    for (const viewW of [350, 400, 500, 640]) {
      const { g, rec } = fight(act, viewW);
      expect(rec.damage, `폭 ${viewW}`).toBe(0);
      expect(rec.boss("miss"), `폭 ${viewW}`).toBe(0);
      expect(rec.boss("catch"), `폭 ${viewW}`).toBe(BOSS_HP);
      expect(g.battle === null || g.phase === "arrived").toBe(true);
    }
  });

  test("걸리는 시간은 막 순서대로 약 16, 17, 18, 19초다", () => {
    const expected = [16, 17, 18, 19];
    for (let act = 0; act < 4; act++) {
      const { seconds } = fight(act, 640);
      expect(seconds, `${act + 1}막`).toBeGreaterThan(expected[act] - 1.5);
      expect(seconds, `${act + 1}막`).toBeLessThan(expected[act] + 1.5);
    }
  });

  test("한 번 놓칠 때마다 3초에서 6초 사이로 길어진다(명세는 약 4–5초, 1막은 공격이 하나뿐이라 3.2초)", () => {
    for (let act = 0; act < 4; act++) {
      const clean = fight(act).seconds;
      const missed = fight(act, 640, { skipBossItems: 1 }).seconds;
      expect(missed - clean, `${act + 1}막`).toBeGreaterThan(3);
      expect(missed - clean, `${act + 1}막`).toBeLessThan(6);
    }
  });

  test("마지막 보스를 쓰러뜨리면 집에 도착한다", () => {
    const { g } = fight(3);
    expect(g.phase).toBe("arrived");
    run(g, 2);
    expect(g.result?.arrived).toBe(true);
    expect(g.result?.ending).toBe("true");
  });

  test("아무것도 누르지 않으면 어느 보스에게서든 쓰러지고 그 막의 새드엔딩이 나온다", () => {
    for (let act = 0; act < 4; act++) {
      for (const viewW of [350, 640]) {
        const g = bossEngine(act, viewW);
        run(g, 120);
        expect(g.phase, `${act + 1}막 ${viewW}`).toBe("ended");
        expect(g.result?.ending).toBe(`sad-${act + 1}`);
        expect(g.result?.arrived).toBe(false);
        expect(g.battle!.bossHp).toBe(BOSS_HP);
      }
    }
  });

  test("보스전에 체력이 0이 되면 그 자리에서 쓰러진다", () => {
    const g = bossEngine(2);
    g.hp = 1;
    stepUntil(g, () => g.phase !== "running");
    expect(g.phase).toBe("dying");
    expect(g.hp).toBe(0);
  });
});

describe("보스 보너스와 점수", () => {
  const bonusOf = (act: number, options: Parameters<typeof createBot>[0]) => {
    const { g } = fight(act, 640, options);
    return g.bonus;
  };

  test("쓰러뜨리면 500, 한 번도 맞지 않았으면 300, 아이템을 한 번도 놓치지 않았으면 200을 더 준다", () => {
    expect(BOSS_BONUS).toEqual({ defeat: 500, clean: 300, swift: 200 });
    for (let act = 0; act < 4; act++) {
      expect(bonusOf(act, {})).toBe(1000);
      expect(bonusOf(act, { skipBossItems: 1 })).toBe(800);
      expect(bonusOf(act, { takeHits: 1 })).toBe(700);
      expect(bonusOf(act, { takeHits: 1, skipBossItems: 1 })).toBe(500);
    }
  });

  test("받은 보너스가 화면에 보인다", () => {
    const { g } = fight(0, 640, { skipBossItems: 1 });
    expect(g.popup?.items).toEqual([
      ["격파", 500],
      ["무피해", 300],
    ]);
    const { g: clean } = fight(1);
    expect(clean.popup?.items).toEqual([
      ["격파", 500],
      ["무피해", 300],
      ["한 번에", 200],
    ]);
  });

  test("쓰러뜨리면 '팀장 격파!'가 보인다", () => {
    const g = bossEngine(0);
    const bot = createBot();
    while (g.battle!.stage !== "defeat") {
      bot(g);
      g.step();
    }
    expect(g.banner).not.toBe("팀장 격파!");
    while (g.battle!.stageTime < 0.5) g.step();
    expect(g.banner).toBe("팀장 격파!");
  });

  test("점수 = 달린 거리 + 동전 + 보스 보너스, 도착하면 도착 2000점과 남은 체력 500점을 더한다", () => {
    const g = new Engine({ seed: 21 });
    const bot = createBot();
    while (g.phase !== "ended") {
      bot(g);
      g.step();
    }
    const r = g.result!;
    expect(r.arrived).toBe(true);
    expect(r.score).toBe(
      Math.floor(TOTAL_DISTANCE / 10) + r.coins * 20 + 4 * 1000 + 2000 + r.hp * 500
    );
  });

  test("쓰러지면 도착 보너스 없이 거리와 동전과 받은 보스 보너스만 점수가 된다", () => {
    const g = new Engine({ seed: 5 });
    const bot = createBot();
    // 1막 보스를 쓰러뜨린 뒤 2막의 첫 구멍에서 쓰러질 때까지 달린다
    while (g.act === 0 || g.battle) {
      bot(g);
      g.step();
    }
    expect(g.bonus).toBe(1000);
    while (g.phase !== "ended") g.step();
    expect(g.result!.score).toBe(Math.floor(g.dist / 10) + g.coins * 20 + 1000);
  });
});

describe("보스전과 시간", () => {
  test("화면 주사율이 60Hz든 144Hz든 보스전의 길이와 판정이 같다", () => {
    const at = (hz: number) => {
      const g = bossEngine(1);
      g.hp = 2;
      const events: number[] = [];
      for (let i = 0; i < hz * 60 && g.phase === "running"; i++) {
        g.advance(1 / hz);
        for (const e of g.drainEvents()) if (e.type === "damage") events.push(Math.round(g.t * 10));
      }
      return { t: g.t, hp: g.hp, events, phase: g.phase };
    };
    const a = at(60);
    const b = at(144);
    expect(a.events.length).toBe(b.events.length);
    expect(Math.abs(a.t - b.t)).toBeLessThan(0.05);
    expect(a.phase).toBe(b.phase);
  });

  test("멈춘 동안(시간을 흘려 보내지 않는 동안)에는 보스전이 진행되지 않는다", () => {
    const g = bossEngine(0);
    run(g, 3);
    const snapshot = JSON.stringify({ f: g.battle!.fight, s: g.battle!.shots, t: g.t });
    g.advance(0);
    expect(JSON.stringify({ f: g.battle!.fight, s: g.battle!.shots, t: g.t })).toBe(snapshot);
  });

  test("속도는 막의 기본 속도를 따른다", () => {
    const g = bossEngine(3);
    expect(g.speed).toBe(actSpeed(3));
  });
});
