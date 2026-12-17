/**
 * 이 브라우저에서 이야기 세 컷을 본 적이 있는지 기억한다.
 * 저장소가 막혀 있어도(사생활 보호 모드 등) 예외 없이 동작하고, 그 방문 동안은 메모리에 기억한다.
 */
export const STORY_SEEN_KEY = "playbook:story-seen:v1";

let memorySeen = false;

export function hasSeenStory(): boolean {
  if (memorySeen) return true;
  try {
    return window.localStorage.getItem(STORY_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** 끝까지 봤거나 건너뛴 경우 모두 본 것으로 친다. */
export function markStorySeen(): void {
  memorySeen = true;
  try {
    window.localStorage.setItem(STORY_SEEN_KEY, "1");
  } catch {
    // 저장이 막혀 있으면 이번 방문 동안만 기억한다.
  }
}

/** 최고 점수가 있는 사람도 이미 해 본 사람이므로 이야기를 건너뛴다. */
export function shouldShowStory(best: number): boolean {
  return best <= 0 && !hasSeenStory();
}

/** 테스트에서 방문 사이를 흉내 낼 때 쓴다. */
export function resetStorySeenMemory() {
  memorySeen = false;
}
