import type { EndingId } from "@/lib/game/engine";

/** 결과 화면의 엔딩 제목과 문구. 네 새드엔딩과 트루엔딩의 문구는 서로 다르다. */
export const ENDING_COPY: Record<EndingId, { title: string; caption: string; scene: string }> = {
  "sad-1": {
    title: "퇴근 실패",
    caption: "회사 문 앞에서 붙잡혔습니다. 오늘도 모니터가 환하게 반겨 줍니다.",
    scene: "회사로 끌려와 야근하는 모습",
  },
  "sad-2": {
    title: "회식 당첨",
    caption: "한강 바람을 맞기도 전에 끌려왔습니다. 상추를 싸는 손이 슬픕니다.",
    scene: "음식점에서 슬픈 얼굴로 회식하는 모습",
  },
  "sad-3": {
    title: "카페 야근",
    caption: "고속도로 옆 카페가 사무실이 됐습니다. 아메리카노만 식어 갑니다.",
    scene: "카페에서 노트북으로 야근하는 모습",
  },
  "sad-4": {
    title: "현관 앞 야근",
    caption: "문고리를 잡은 순간 전화가 울렸습니다. 신발도 못 벗고 노트북을 폅니다.",
    scene: "집 문 앞에 주저앉아 노트북을 여는 모습",
  },
  true: {
    title: "퇴근 성공!",
    caption: "잠옷으로 갈아입고 이불 속으로. 오늘 밤은 아무도 찾지 못합니다.",
    scene: "집에서 잠옷을 입고 자는 모습",
  },
};
