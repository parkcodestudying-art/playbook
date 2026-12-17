import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { CoverOverlay, StoryOverlay } from "@/components/game/cover";

// jsdom에는 canvas가 없어서 장면 그림은 자리만 확인한다.
vi.mock("@/components/game/scene-canvas", () => ({
  SceneCanvas: ({ label }: { label: string }) => <div role="img" aria-label={label} />,
}));

describe("표지", () => {
  test("게임 이름, 한 줄 문구, 탈출 시작 버튼이 실제 글자로 있다", () => {
    render(<CoverOverlay best={0} onStart={() => {}} />);

    expect(screen.getByRole("heading", { level: 1, name: "사팤 대탈출!" })).toBeInTheDocument();
    expect(screen.getByText("오늘은 꼭, 집에 간다.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "탈출 시작" })).toBeInTheDocument();
  });

  test("들어오면 탈출 시작 버튼이 먼저 골라져 있다", () => {
    render(<CoverOverlay best={0} onStart={() => {}} />);
    expect(screen.getByRole("button", { name: "탈출 시작" })).toHaveFocus();
  });

  test("버튼을 누르면 한 번만 출발한다", () => {
    const onStart = vi.fn();
    render(<CoverOverlay best={0} onStart={onStart} />);

    fireEvent.click(screen.getByRole("button", { name: "탈출 시작" }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test("버튼이 아닌 곳을 눌러도 한 번만 출발한다", () => {
    const onStart = vi.fn();
    const { container } = render(<CoverOverlay best={0} onStart={onStart} />);

    fireEvent.click(container.firstElementChild!);
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test("최고 점수는 있을 때만 보이고 자리는 미리 잡아 둔다", () => {
    const { rerender } = render(<CoverOverlay best={0} onStart={() => {}} />);
    expect(screen.queryByText(/최고 점수/)).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(/최고 점수/)).toHaveClass("invisible");

    rerender(<CoverOverlay best={11840} onStart={() => {}} />);
    expect(screen.getByText("최고 점수 11,840")).not.toHaveAttribute("aria-hidden", "true");
  });
});

describe("이야기", () => {
  const COPY = [
    ["저녁 6시, LG 사이언스 파크의 퇴근 시간입니다.", "다음"],
    ["그런데 오늘따라 다들 나를 찾습니다.", "다음"],
    ["잡히면 야근, 도착하면 퇴근. 사팤에서 집까지 달리세요!", "달리기"],
  ] as const;

  test.each(COPY.map((c, i) => [i, ...c] as const))("컷 %i의 문구와 버튼", (cut, caption, button) => {
    render(<StoryOverlay cut={cut} onNext={() => {}} onSkip={() => {}} />);

    expect(screen.getByText(caption)).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("button", { name: button })).toHaveFocus();
    expect(screen.getByRole("button", { name: "건너뛰기" })).toBeInTheDocument();
  });

  test("버튼이나 화면을 누르면 한 번에 한 컷만 넘어간다", () => {
    const onNext = vi.fn();
    const { container } = render(<StoryOverlay cut={0} onNext={onNext} onSkip={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(onNext).toHaveBeenCalledTimes(1);
    fireEvent.click(container.firstElementChild!);
    expect(onNext).toHaveBeenCalledTimes(2);
  });

  test("건너뛰기는 다음 컷으로 넘기지 않고 바로 건너뛴다", () => {
    const onNext = vi.fn();
    const onSkip = vi.fn();
    render(<StoryOverlay cut={1} onNext={onNext} onSkip={onSkip} />);

    fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onNext).not.toHaveBeenCalled();
  });

  test("컷이 바뀌면 그 컷의 중요한 버튼이 다시 골라진다", () => {
    const { rerender } = render(<StoryOverlay cut={0} onNext={() => {}} onSkip={() => {}} />);
    screen.getByRole("button", { name: "건너뛰기" }).focus();

    rerender(<StoryOverlay cut={2} onNext={() => {}} onSkip={() => {}} />);
    expect(screen.getByRole("button", { name: "달리기" })).toHaveFocus();
  });
});
