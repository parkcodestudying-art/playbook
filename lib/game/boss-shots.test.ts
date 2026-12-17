import { expect, test } from "vitest";

import { DOT_SHOTS } from "@/lib/game/art/bosses";
import { BOSSES } from "@/lib/game/boss";

// 말풍선과 전화(call, talk)는 art.drawShot이, 나머지는 bosses.ts의 drawShot이 그린다.
const DRAWN_BY_ART = ["call", "talk"];

test("모든 보스의 공격 모양은 그리는 쪽이 알고 있어 화면에 보인다", () => {
  for (const b of BOSSES) {
    expect([...DRAWN_BY_ART, ...DOT_SHOTS], `${b.name}의 공격 모양 ${b.shot}`).toContain(b.shot);
  }
});
