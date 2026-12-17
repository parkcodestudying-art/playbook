import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { CountdownOverlay, PauseOverlay, ResultOverlay, StartOverlay } from "@/components/game/overlays";
import type { RunResult } from "@/lib/game/engine";

// jsdom에는 canvas가 없어서 엔딩 그림은 자리만 확인한다.
vi.mock("@/components/game/ending-canvas", () => ({
  EndingCanvas: ({ label }: { label: string }) => <div role="img" aria-label={label} />,
}));

const defeat: RunResult = {
  ending: "sad-2",
  arrived: false,
  act: 1,
  score: 12345,
  coins: 40,
  hp: 0,
  progress: 0.42,
};

const arrival: RunResult = { ...defeat, ending: "true", arrived: true, act: 3, hp: 2, progress: 1 };

describe("시작 화면", () => {
  test("제목과 출발 버튼을 보여 주고, 버튼을 누르면 한 번만 출발한다", () => {
    const onStart = vi.fn();
    render(<StartOverlay best={0} onStart={onStart} />);

    expect(screen.getByRole("heading", { level: 1, name: "퇴근길 러너" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "눌러서 출발" }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test("화면 아무 곳이나 눌러도 출발한다", () => {
    const onStart = vi.fn();
    const { container } = render(<StartOverlay best={0} onStart={onStart} />);

    fireEvent.pointerDown(container.firstElementChild!, { button: 0 });
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test("최고 점수가 없으면 숨기고, 있으면 천 단위 구분으로 보여 준다", () => {
    const { rerender } = render(<StartOverlay best={0} onStart={() => {}} />);
    expect(screen.queryByText(/최고 점수/)).toHaveAttribute("aria-hidden", "true");

    rerender(<StartOverlay best={12345} onStart={() => {}} />);
    expect(screen.getByText("최고 점수 12,345")).not.toHaveAttribute("aria-hidden", "true");
  });
});

describe("일시정지 화면", () => {
  test("계속하기와 처음부터가 각각 맞는 동작을 부른다", () => {
    const onResume = vi.fn();
    const onRestart = vi.fn();
    render(<PauseOverlay onResume={onResume} onRestart={onRestart} />);

    expect(screen.getByRole("dialog", { name: "일시정지" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "계속하기" }));
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onRestart).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "처음부터" }));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  test("계속하기 버튼이 처음부터 포커스를 받는다", () => {
    render(<PauseOverlay onResume={() => {}} onRestart={() => {}} />);
    expect(screen.getByRole("button", { name: "계속하기" })).toHaveFocus();
  });
});

describe("카운트다운", () => {
  test("남은 초를 보여 준다", () => {
    render(<CountdownOverlay count={2} />);
    expect(screen.getByRole("status", { name: "2초 뒤에 이어집니다" })).toHaveTextContent("2");
  });
});

describe("결과 화면", () => {
  test("쓰러진 막, 집까지의 비율, 점수와 최고 점수를 보여 준다", () => {
    render(
      <ResultOverlay
        result={defeat}
        outcome={{ best: 20000, previous: 20000, isRecord: false }}
        ready
        onRestart={() => {}}
      />
    );

    expect(screen.getByRole("dialog", { name: "회식 당첨 결과" })).toBeInTheDocument();
    expect(screen.getByText("12,345")).toBeInTheDocument();
    expect(screen.getByText("20,000")).toBeInTheDocument();
    expect(screen.getByText("한강에서 쓰러졌습니다. 집까지 42% 왔습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("도착하면 쓰러졌다는 문구를 보여 주지 않는다", () => {
    render(
      <ResultOverlay
        result={arrival}
        outcome={{ best: 12345, previous: 0, isRecord: true }}
        ready
        onRestart={() => {}}
      />
    );

    expect(screen.getByRole("dialog", { name: "퇴근 성공! 결과" })).toBeInTheDocument();
    expect(screen.queryByText(/쓰러졌습니다/)).not.toBeInTheDocument();
  });

  test("첫 기록과 새 기록을 구분해서 알려 준다", () => {
    const { rerender } = render(
      <ResultOverlay
        result={defeat}
        outcome={{ best: 12345, previous: 0, isRecord: true }}
        ready
        onRestart={() => {}}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("첫 기록!");

    rerender(
      <ResultOverlay
        result={defeat}
        outcome={{ best: 12345, previous: 9000, isRecord: true }}
        ready
        onRestart={() => {}}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("새 기록!");
  });

  test("준비되기 전에는 다시 달리기를 누를 수 없고, 준비되면 한 번 눌러 다시 달린다", () => {
    const onRestart = vi.fn();
    const outcome = { best: 12345, previous: 0, isRecord: true };
    const { rerender } = render(
      <ResultOverlay result={defeat} outcome={outcome} ready={false} onRestart={onRestart} />
    );

    const button = screen.getByRole("button", { name: "다시 달리기" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onRestart).not.toHaveBeenCalled();

    rerender(<ResultOverlay result={defeat} outcome={outcome} ready onRestart={onRestart} />);
    expect(screen.getByRole("button", { name: "다시 달리기" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "다시 달리기" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "다시 달리기" }));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });
});
