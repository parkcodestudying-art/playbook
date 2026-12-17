"use client";

import { PauseIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  CountdownOverlay,
  PauseOverlay,
  ResultOverlay,
  StartOverlay,
} from "@/components/game/overlays";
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

type Screen = "start" | "run" | "paused" | "countdown" | "result";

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
  const previewRef = useRef<Engine | null>(null);
  const screenRef = useRef<Screen>("start");
  const readyRef = useRef(false);
  const frameRef = useRef<Frame>({ viewW: 640, width: 0, height: 0 });

  const [screen, setScreenState] = useState<Screen>("start");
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
    if (screenRef.current !== "start" && screenRef.current !== "result" && screenRef.current !== "paused") {
      return;
    }
    const viewW = frameRef.current.viewW;
    engineRef.current = new Engine({ seed: Math.floor(Math.random() * 2 ** 32), viewW });
    readyRef.current = false;
    setReady(false);
    setEnded(null);
    setHud({ banner: null, hint: null, low: false });
    // 방금 누른 단추나 키가 다음 입력을 가로채지 않게 한다.
    (document.activeElement as HTMLElement | null)?.blur?.();
    setScreen("run");
  }, [setScreen]);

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
    previewRef.current = new Engine({ seed: 1, viewW: frame.viewW });
  }, [frame]);

  /* ───────── 그리기와 진행 ───────── */

  // 시작 화면: 첫 막의 풍경을 가만히 보여 준다
  useEffect(() => {
    if (screen !== "start" || !frame.width) return;
    const t0 = performance.now();
    const draw = () => {
      const r = rendererRef.current;
      const g = previewRef.current;
      if (r && g) r.draw(g, 0, { idle: true, time: (performance.now() - t0) / 1000 });
    };
    draw();
    const id = window.setInterval(draw, 100);
    return () => window.clearInterval(id);
  }, [screen, frame]);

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
      if (s === "start") {
        if (jumpKey || e.code === "Enter") {
          e.preventDefault();
          startRun();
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
  }, [startRun, pause, resume]);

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
            aria-label="퇴근길 러너 게임 화면"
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

      {screen === "start" && <StartOverlay best={best} onStart={startRun} />}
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
