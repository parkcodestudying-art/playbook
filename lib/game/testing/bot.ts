import { SHOT_FLIGHT } from "@/lib/game/config";
import type { Engine } from "@/lib/game/engine";

export interface BotOptions {
  /** 달리는 구간의 질주 아이템도 먹는다. */
  collectItems?: boolean;
  /** 보스전 아이템을 이만큼 놓친 뒤부터 먹는다. */
  skipBossItems?: number;
  /** 보스의 낮은 공격을 이만큼은 일부러 맞는다. */
  takeHits?: number;
}

/**
 * 테스트용 완벽한 플레이어. 위험의 가운데에서 점프의 꼭대기가 오도록 뛰고,
 * 넓은 구멍은 첫 점프의 꼭대기에서 한 번 더 뜁니다. 보스전에서는 낮은 공격에 맞춰 뛰고(연속 공격은
 * 더블 점프), 높은 공격은 그대로 달리며, 아이템이 닿는 순간에 맞춰 뛰어 먹습니다.
 * "어떤 순서로 나와도 한 번도 다치지 않고 집까지 갈 수 있다"를 확인하는 데 씁니다.
 */
export function createBot({ collectItems = false, skipBossItems = 0, takeHits = 0 }: BotOptions = {}) {
  let wantDouble = false;
  let hitsToTake = takeHits;
  const taken = new Set<number>();

  return (g: Engine) => {
    if (g.phase !== "running" || g.riding) return;
    const v = g.speed;
    const grounded = g.y <= 0 && g.vy <= 0 && !g.falling;

    if (wantDouble && g.jumps === 1 && g.vy <= 0) {
      g.jump();
      wantDouble = false;
      return;
    }
    if (!grounded) return;

    if (g.battle) {
      fightBoss(g);
      return;
    }

    for (const h of g.level.hazards) {
      if (h.x + h.w < g.dist) continue;
      const lead = h.x + h.w / 2 - g.dist;
      if (h.type === "gap" && h.wide) {
        if (lead <= 0.548 * v) {
          g.jump();
          wantDouble = true;
        }
      } else if (lead <= 0.36 * v) {
        g.jump();
      }
      break;
    }
    if (g.vy > 0) return;

    if (collectItems && !g.effect) {
      for (const it of g.level.items) {
        const lead = it.x - g.dist;
        if (lead > 0 && lead <= 0.3 * v) {
          g.jump();
          return;
        }
      }
    }
  };

  function fightBoss(g: Engine) {
    const b = g.battle!;
    if (b.stage !== "fight") return;
    const left = (o: { born: number }) => o.born + SHOT_FLIGHT - b.fight;
    const upcoming = [...b.shots, ...(b.plan?.shots ?? [])]
      .filter((s) => left(s) > 0.02)
      .sort((a, c) => a.born - c.born);
    const s = upcoming[0];
    if (s && !s.high && left(s) <= 0.3) {
      const pair = upcoming[1] && upcoming[1].born - s.born < 0.6;
      if (!pair || left(s) <= 0.25) {
        if (hitsToTake > 0 && !taken.has(s.born)) {
          hitsToTake--;
          taken.add(s.born);
        }
        if (!taken.has(s.born)) {
          g.jump();
          wantDouble = !!pair;
        }
      }
      return;
    }
    const item = b.item;
    if (
      item &&
      b.misses >= skipBossItems &&
      (!s || left(item) < left(s)) &&
      left(item) <= (item.high ? 0.55 : 0.3)
    ) {
      g.jump();
      wantDouble = item.high;
    }
  }
}

/** 끝나거나 제한 시간이 될 때까지 봇이 달린다. */
export function runWithBot(g: Engine, { maxSeconds = 400, ...options }: BotOptions & { maxSeconds?: number } = {}) {
  const bot = createBot(options);
  const damage: string[] = [];
  while (g.phase !== "ended" && g.t < maxSeconds) {
    bot(g);
    g.step();
    for (const e of g.drainEvents()) if (e.type === "damage") damage.push(e.cause);
  }
  return { damage, seconds: g.t };
}
