import { SHOT_FLIGHT } from "@/lib/game/config";
import type { Engine } from "@/lib/game/engine";

/**
 * 테스트용 완벽한 플레이어. 위험의 가운데에서 점프의 꼭대기가 오도록 뛰고,
 * 넓은 구멍은 첫 점프의 꼭대기에서 한 번 더 뜁니다.
 * "어떤 순서로 나와도 한 번도 다치지 않고 집까지 갈 수 있다"를 확인하는 데 씁니다.
 */
export function createBot({ collectItems = false } = {}) {
  let wantDouble = false;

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

    if (g.attack) {
      for (const s of g.attack.plan.shots) {
        const untilHit = s.offset + SHOT_FLIGHT - g.attack.t;
        if (s.height === "low" && untilHit >= 0 && untilHit <= 0.36) {
          g.jump();
          return;
        }
      }
    }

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
}

/** 끝나거나 제한 시간이 될 때까지 봇이 달린다. */
export function runWithBot(g: Engine, { collectItems = false, maxSeconds = 400 } = {}) {
  const bot = createBot({ collectItems });
  const damage: string[] = [];
  while (g.phase !== "ended" && g.t < maxSeconds) {
    bot(g);
    g.step();
    for (const e of g.drainEvents()) if (e.type === "damage") damage.push(e.cause);
  }
  return { damage, seconds: g.t };
}
