import { expect, test } from "vitest";

import { ENDING_COPY } from "@/lib/game/ending-copy";

test("엔딩 다섯 장의 제목과 문구는 시안과 같고 서로 다르다", () => {
  expect(Object.fromEntries(Object.entries(ENDING_COPY).map(([k, v]) => [k, [v.title, v.caption]]))).toEqual({
    "sad-1": ["퇴근 실패", "팀장의 ‘하나만 더’에 붙잡혔습니다. 서류가 앉은키만큼 쌓였습니다."],
    "sad-2": ["회식 당첨", "부장이 채워 주는 잔에 눈물이 먼저 고입니다. 고기는 잘 익었습니다."],
    "sad-3": ["카페 야근", "고객사의 ‘진짜 최종’이 여섯 번째입니다. 커피도 여섯 잔째입니다."],
    "sad-4": ["현관 앞 야근", "문만 열면 집인데 긴급 이슈가 먼저 도착했습니다."],
    true: ["퇴근 성공!", "휴대전화를 끄고 이불 속으로. 꿈에서는 벌써 주말입니다."],
  });
  const all = Object.values(ENDING_COPY);
  expect(new Set(all.map((c) => c.title)).size).toBe(5);
  expect(new Set(all.map((c) => c.caption)).size).toBe(5);
  expect(new Set(all.map((c) => c.scene)).size).toBe(5);
});

test("새드엔딩의 장면 설명에는 그 막의 보스가 나온다", () => {
  expect(ENDING_COPY["sad-1"].scene).toContain("팀장");
  expect(ENDING_COPY["sad-2"].scene).toContain("부장");
  expect(ENDING_COPY["sad-3"].scene).toContain("고객사");
  expect(ENDING_COPY["sad-4"].scene).toContain("긴급 이슈");
});
