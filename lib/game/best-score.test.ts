import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  BEST_SCORE_KEY,
  getBestScore,
  recordScore,
  resetBestScoreMemory,
} from "@/lib/game/best-score";

beforeEach(() => {
  window.localStorage.clear();
  resetBestScoreMemory();
});
afterEach(() => vi.restoreAllMocks());

test("기록이 없으면 0이다", () => {
  expect(getBestScore()).toBe(0);
});

test("더 높은 점수를 냈을 때만 최고 점수가 바뀐다", () => {
  expect(recordScore(1200)).toEqual({ best: 1200, previous: 0, isRecord: true });
  expect(recordScore(900)).toEqual({ best: 1200, previous: 1200, isRecord: false });
  expect(recordScore(1200).isRecord).toBe(false);
  expect(recordScore(3000)).toEqual({ best: 3000, previous: 1200, isRecord: true });
  expect(window.localStorage.getItem(BEST_SCORE_KEY)).toBe("3000");
});

test("페이지를 새로 열어도(메모리를 잃어도) 저장된 최고 점수가 남아 있다", () => {
  recordScore(4321);
  resetBestScoreMemory();
  expect(getBestScore()).toBe(4321);
});

test("저장된 값이 깨져 있으면 0으로 본다", () => {
  window.localStorage.setItem(BEST_SCORE_KEY, "abc");
  expect(getBestScore()).toBe(0);
  window.localStorage.setItem(BEST_SCORE_KEY, "-5");
  expect(getBestScore()).toBe(0);
});

test("브라우저가 저장을 막아도 오류 없이 이번 방문의 최고 점수를 보여 준다", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError");
  });
  expect(getBestScore()).toBe(0);
  expect(recordScore(777)).toEqual({ best: 777, previous: 0, isRecord: true });
  expect(getBestScore()).toBe(777);
  expect(recordScore(500).isRecord).toBe(false);
});

test("예전 방식으로 저장된 최고 점수는 보여 주지도 비교하지도 않는다", () => {
  window.localStorage.setItem("commute-runner:best-score", "12100");
  expect(getBestScore()).toBe(0);
  expect(recordScore(3000)).toEqual({ best: 3000, previous: 0, isRecord: true });
  expect(window.localStorage.getItem("commute-runner:best-score")).toBe("12100");
  expect(window.localStorage.getItem(BEST_SCORE_KEY)).toBe("3000");
});
