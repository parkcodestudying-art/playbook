import type { EndingId } from "@/lib/game/engine";

/** 결과 화면의 엔딩 제목과 문구. 네 새드엔딩과 트루엔딩의 문구는 서로 다르다. */
export const ENDING_COPY: Record<EndingId, { title: string; caption: string; scene: string }> = {
  "sad-1": {
    title: "퇴근 실패",
    caption: "팀장의 ‘하나만 더’에 붙잡혔습니다. 서류가 앉은키만큼 쌓였습니다.",
    scene: "밤의 사무실에서 넋이 나간 채 앉아 있는데, 팀장이 웃으며 어깨를 짚는 모습",
  },
  "sad-2": {
    title: "회식 당첨",
    caption: "부장이 채워 주는 잔에 눈물이 먼저 고입니다. 고기는 잘 익었습니다.",
    scene: "고깃집에서 취한 부장이 따라 주는 술잔을 울면서 받는 모습",
  },
  "sad-3": {
    title: "카페 야근",
    caption: "고객사의 ‘진짜 최종’이 여섯 번째입니다. 커피도 여섯 잔째입니다.",
    scene: "비 오는 밤 카페에서 졸린 채 고객사의 화상 통화를 받는 모습",
  },
  "sad-4": {
    title: "현관 앞 야근",
    caption: "문만 열면 집인데 긴급 이슈가 먼저 도착했습니다.",
    scene: "집 문 앞에 긴급 이슈가 나타나 주저앉은 채 노트북을 드는 모습",
  },
  true: {
    title: "퇴근 성공!",
    caption: "휴대전화를 끄고 이불 속으로. 꿈에서는 벌써 주말입니다.",
    scene: "위에서 내려다본 침대에서 휴대전화를 끄고 고양이와 함께 자는 모습",
  },
};
