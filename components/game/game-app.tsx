"use client";

import { PauseIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { CoverOverlay, STORY_CUTS, StoryOverlay } from "@/components/game/cover";
import { CountdownOverlay, PauseOverlay, ResultOverlay } from "@/components/game/overlays";
import { Button } from "@/components/ui/button";
import {
  getBestScore,
  getServerBestScore,
  recordScore,
  subscribeBestScore,
  type RecordOutcome,
} from "@/lib/game/best-score";
import { Engine, type RunResult } from "@/lib/game/engine";
import { Renderer, fitStage } from "@/lib/game/renderer";
import { markStorySeen, shouldShowStory } from "@/lib/game/story-seen";

type Screen = "cover" | "story" | "run" | "paused" | "countdown" | "result";

/** 결과가 나온 뒤 이 시간이 지나야 다시 달릴 수 있다. 쓰러지기 직전의 연타가 결과를 넘기지 않게 한다. */
const RESULT_LOCK_MS = 900;
const COUNTDOWN_FROM = 3;

interface Frame {
  viewW: number;
  width: number;
  height: number;
}

export function GameApp() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const screenRef = useRef<Screen>("cover");
  const readyRef = useRef(false);
  const cutRef = useRef(0);
  const frameRef = useRef<Frame>({ viewW: 640, width: 0, height: 0 });

  const [screen, setScreenState] = useState<Screen>("cover");
  const [cut, setCut] = useState(0);
  const [frame, setFrame] = useState<Frame>({ viewW: 640, width: 0, height: 0 });
  const [hud, setHud] = useState<{ banner: string | null; hint: string | null; low: boolean }>({
    banner: null,
    hint: null,
    low: false,
  });
  const [ended, setEnded] = useState<{ result: RunResult; outcome: RecordOutcome } | null>(null);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(COUNTDOWN_FROM);

  const best = useSyncExternalStore(subscribeBestScore, getBestScore, getServerBestScore);

  const setScreen = useCallback((s: Screen) => {
    screenRef.current = s;
    setScreenState(s);
  }, []);

  /* ───────── 화면 흐름 ───────── */

  const startRun = useCallback(() => {
    const from = screenRef.current;
    if (from !== "cover" && from !== "story" && from !== "result" && from !== "paused") return;
    const viewW = frameRef.current.viewW;
    const engine = new Engine({ seed: Math.floor(Math.random() * 2 ** 32), viewW });
    engineRef.current = engine;
    // 표지나 컷이 사라지는 첫 화면부터 달리기 장면이 그려져 있게 한다.
    rendererRef.current?.draw(engine, 0);
    readyRef.current = false;
    setReady(false);
    setEnded(null);
    setHud({ banner: null, hint: null, low: false });
    // 방금 누른 단추나 키가 다음 입력을 가로채지 않게 한다.
    (document.activeElement as HTMLElement | null)?.blur?.();
    setScreen("run");
  }, [setScreen]);

  /** 표지에서 출발: 처음 온 사람은 이야기를, 다시 온 사람은 바로 달리기를 본다. */
  const leaveCover = useCallback(() => {
    if (screenRef.current !== "cover") return;
    if (shouldShowStory(getBestScore())) {
      cutRef.current = 0;
      setCut(0);
      setScreen("story");
    } else {
      startRun();
    }
  }, [setScreen, startRun]);

  const nextCut = useCallback(() => {
    if (screenRef.current !== "story") return;
    if (cutRef.current < STORY_CUTS - 1) {
      cutRef.current += 1;
      setCut(cutRef.current);
    } else {
      markStorySeen();
      startRun();
    }
  }, [startRun]);

  const skipStory = useCallback(() => {
    if (screenRef.current !== "story") return;
    markStorySeen();
    startRun();
  }, [startRun]);

  const pause = useCallback(() => {
    const s = screenRef.current;
    if (s === "run" || s === "countdown") setScreen("paused");
  }, [setScreen]);

  const resume = useCallback(() => {
    if (screenRef.current !== "paused") return;
    setCount(COUNTDOWN_FROM);
    setScreen("countdown");
  }, [setScreen]);

  /* ───────── 화면 크기 ───────── */

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const r = box.getBoundingClientRect();
      const next = fitStage(r.width, r.height);
      frameRef.current = next;
      setFrame((prev) =>
        prev.viewW === next.viewW && prev.width === next.width && prev.height === next.height
          ? prev
          : next
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frame.width) return;
    rendererRef.current ??= new Renderer(canvas);
    rendererRef.current.resize(frame.viewW, frame.width, frame.height);
    engineRef.current?.setViewWidth(frame.viewW);
  }, [frame]);

  /* ───────── 그리기와 진행 ───────── */

  // 멈춘 동안에도 크기가 바뀌면 마지막 장면을 다시 그린다
  useEffect(() => {
    if (screen === "paused" || screen === "countdown" || screen === "result") {
      const g = engineRef.current;
      if (g) rendererRef.current?.draw(g, g.alpha);
    }
  }, [screen, frame]);

  useEffect(() => {
    if (screen !== "run") return;
    const g = engineRef.current;
    const r = rendererRef.current;
    if (!g || !r) return;
    g.resetClock();
    let last = performance.now();
    let raf = 0;
    let shownBanner: string | null = "";
    let shownHint: string | null = "";
    let shownLow = false;

    const tick = (now: number) => {
      g.advance((now - last) / 1000);
      last = now;
      let finished: RunResult | null = null;
      for (const e of g.drainEvents()) if (e.type === "ended") finished = e.result;
      r.draw(g, g.alpha);

      const banner = g.banner;
      const hint = g.hint;
      const low = g.hintLow;
      if (banner !== shownBanner || hint !== shownHint || low !== shownLow) {
        shownBanner = banner;
        shownHint = hint;
        shownLow = low;
        setHud({ banner, hint, low });
      }
      if (finished) {
        const outcome = recordScore(finished.score);
        setEnded({ result: finished, outcome });
        setScreen("result");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [screen, setScreen]);

  // 결과가 나온 뒤 잠깐은 입력을 받지 않는다
  useEffect(() => {
    if (screen !== "result") return;
    const id = window.setTimeout(() => {
      readyRef.current = true;
      setReady(true);
    }, RESULT_LOCK_MS);
    return () => window.clearTimeout(id);
  }, [screen]);

  // 3, 2, 1
  useEffect(() => {
    if (screen !== "countdown") return;
    let left = COUNTDOWN_FROM;
    const id = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(id);
        setScreen("run");
      } else {
        setCount(left);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, setScreen]);

  /* ───────── 입력과 자동 정지 ───────── */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const s = screenRef.current;
      const jumpKey = e.code === "Space" || e.code === "ArrowUp";
      // 버튼에 고른 채 누른 스페이스와 Enter는 버튼이 직접 받는다. 여기서도 받으면 두 번 처리된다.
      const onButton = document.activeElement instanceof HTMLButtonElement;
      const confirmKey = e.code === "ArrowUp" || (!onButton && (e.code === "Space" || e.code === "Enter"));
      if (s === "cover") {
        if (confirmKey) {
          e.preventDefault();
          leaveCover();
        }
      } else if (s === "story") {
        if (confirmKey) {
          e.preventDefault();
          nextCut();
        } else if (e.code === "Escape") {
          skipStory();
        }
      } else if (s === "run") {
        if (jumpKey) {
          e.preventDefault();
          engineRef.current?.jump();
        } else if (e.code === "Escape") {
          pause();
        }
      } else if (s === "paused") {
        if (e.code === "Escape") resume();
      } else if (s === "result") {
        if (readyRef.current && (jumpKey || e.code === "Enter")) {
          e.preventDefault();
          startRun();
        }
      }
    };
    const stop = () => pause();
    const onHide = () => {
      if (document.hidden) pause();
    };
    const orientation = window.matchMedia("(orientation: portrait)");
    const noGesture = (e: Event) => e.preventDefault();

    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", onHide);
    orientation.addEventListener("change", stop);
    document.addEventListener("gesturestart", noGesture);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", onHide);
      orientation.removeEventListener("change", stop);
      document.removeEventListener("gesturestart", noGesture);
    };
  }, [startRun, pause, resume, leaveCover, nextCut, skipStory]);

  const frameStyle = { width: frame.width, height: frame.height };
  const playing = screen === "run" || screen === "paused" || screen === "countdown";

  return (
    <div
      className="fixed inset-0 touch-none overflow-hidden overscroll-none bg-zinc-950 text-white select-none [-webkit-touch-callout:none]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={boxRef} className="absolute inset-0 grid place-items-center">
        <div className="relative" style={frameStyle}>
          <canvas
            ref={canvasRef}
            aria-label="사팤 대탈출! 게임 화면"
            role="img"
            className="block size-full"
          />
          {playing && (
            <div
              aria-live="polite"
              className={`pointer-events-none absolute inset-x-0 ${hud.low ? "top-[47%]" : "top-[27%]"} flex flex-col items-center gap-2 px-3 text-center`}
            >
              {hud.banner && (
                <p className="font-heading text-3xl font-bold text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.6)]">
                  {hud.banner}
                </p>
              )}
              {hud.hint && (
                <p className="rounded-full bg-black/60 px-4 py-1.5 text-sm font-medium text-white">
                  {hud.hint}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 달리는 동안 화면 어디를 눌러도 점프한다 */}
      {screen === "run" && (
        <div
          className="absolute inset-0 z-10"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            engineRef.current?.jump();
          }}
        />
      )}

      {screen === "run" && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute right-3 bottom-3 z-20 opacity-90"
          onClick={pause}
        >
          <PauseIcon data-icon="inline-start" />
          일시정지
        </Button>
      )}

      {screen === "cover" && <CoverOverlay best={best} onStart={leaveCover} />}
      {screen === "story" && <StoryOverlay cut={cut} onNext={nextCut} onSkip={skipStory} />}
      {screen === "paused" && <PauseOverlay onResume={resume} onRestart={startRun} />}
      {screen === "countdown" && <CountdownOverlay count={count} />}
      {screen === "result" && ended && (
        <ResultOverlay
          result={ended.result}
          outcome={ended.outcome}
          ready={ready}
          onRestart={startRun}
        />
      )}
    </div>
  );
}
