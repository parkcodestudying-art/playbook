import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  STORY_SEEN_KEY,
  hasSeenStory,
  markStorySeen,
  resetStorySeenMemory,
  shouldShowStory,
} from "@/lib/game/story-seen";

beforeEach(() => {
  window.localStorage.clear();
  resetStorySeenMemory();
});
afterEach(() => vi.restoreAllMocks());

test("처음 온 브라우저는 이야기를 본 적이 없고 세 컷을 보여 준다", () => {
  expect(hasSeenStory()).toBe(false);
  expect(shouldShowStory(0)).toBe(true);
});

test("이야기를 끝까지 봤거나 건너뛰면 새로 고친 뒤에도 본 것으로 친다", () => {
  markStorySeen();
  resetStorySeenMemory(); // 새로 고침: 메모리는 잃고 저장소만 남는다
  expect(hasSeenStory()).toBe(true);
  expect(shouldShowStory(0)).toBe(false);
});

test("최고 점수가 있으면 이야기를 본 적이 없어도 건너뛴다", () => {
  expect(shouldShowStory(11840)).toBe(false);
});

test("브라우저 저장소가 막혀 있어도 오류 없이 이번 방문 동안은 기억한다", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(hasSeenStory()).toBe(false);
  expect(() => markStorySeen()).not.toThrow();
  expect(hasSeenStory()).toBe(true);
  resetStorySeenMemory();
  expect(shouldShowStory(0)).toBe(true); // 새로 고치면 이야기가 다시 나올 수 있다
});

test("이야기를 봤다는 표시를 브라우저 저장소에 남긴다", () => {
  markStorySeen();
  expect(window.localStorage.getItem(STORY_SEEN_KEY)).toBe("1");
});
