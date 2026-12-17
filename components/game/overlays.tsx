"use client";

import { useEffect, useRef } from "react";

import { EndingCanvas } from "@/components/game/ending-canvas";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RecordOutcome } from "@/lib/game/best-score";
import { ACTS } from "@/lib/game/config";
import { ENDING_COPY } from "@/lib/game/ending-copy";
import type { RunResult } from "@/lib/game/engine";

const fmt = (n: number) => n.toLocaleString("ko-KR");

/** 가로로 든 낮은 휴대폰 화면 */
const SHORT_LANDSCAPE = "[@media(orientation:landscape)_and_(max-height:480px)]";

export function StartOverlay({
  best,
  onStart,
}: {
  best: number;
  onStart: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      className="absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-5 bg-black/35 px-6 text-center"
      onPointerDown={(e) => {
        if (e.button === 0) onStart();
      }}
    >
      <h1 className="font-heading text-5xl font-bold tracking-tight text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.55)] sm:text-6xl">
        퇴근길 러너
      </h1>
      {/* 최고 점수는 서버가 그린 화면에 없으므로 자리를 미리 잡아 두고 값이 생기면 보여 준다. */}
      <p
        className={`rounded-full bg-black/45 px-4 py-1.5 text-sm font-medium text-white ${best > 0 ? "" : "invisible"}`}
        aria-hidden={best <= 0}
      >
        최고 점수 {fmt(best)}
      </p>
      <Button ref={ref} size="lg" className="h-12 px-8 text-base" onClick={onStart}>
        눌러서 출발
      </Button>
    </div>
  );
}

export function PauseOverlay({
  onResume,
  onRestart,
}: {
  onResume: () => void;
  onRestart: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="일시정지"
      className="absolute inset-0 z-30 grid place-items-center bg-black/55 p-4"
    >
      <Card size="sm" className="w-full max-w-xs">
        <CardHeader>
          <CardTitle className="text-lg">일시정지</CardTitle>
          <CardDescription>이어 달리면 3, 2, 1을 센 뒤 출발합니다.</CardDescription>
        </CardHeader>
        <CardFooter className="flex-col gap-2">
          <Button ref={ref} size="lg" className="w-full" onClick={onResume}>
            계속하기
          </Button>
          <Button variant="outline" size="lg" className="w-full" onClick={onRestart}>
            처음부터
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export function CountdownOverlay({ count }: { count: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/35">
      <p
        role="status"
        aria-label={`${count}초 뒤에 이어집니다`}
        className="font-heading text-8xl font-bold text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.6)]"
      >
        {count}
      </p>
    </div>
  );
}

export function ResultOverlay({
  result,
  outcome,
  ready,
  onRestart,
}: {
  result: RunResult;
  outcome: RecordOutcome;
  /** 결과를 볼 수 있게 된 뒤에야 다시 달릴 수 있다 */
  ready: boolean;
  onRestart: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ready) ref.current?.focus();
  }, [ready]);
  const copy = ENDING_COPY[result.ending];
  const percent = Math.round(result.progress * 100);
  const recordLabel = outcome.previous > 0 ? "새 기록!" : "첫 기록!";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${copy.title} 결과`}
      className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-black/60 p-3"
    >
      <Card
        size="sm"
        className={`w-full max-w-md gap-0 py-0 ${SHORT_LANDSCAPE}:max-w-3xl ${SHORT_LANDSCAPE}:flex-row`}
      >
        <div className={`${SHORT_LANDSCAPE}:w-[46%] ${SHORT_LANDSCAPE}:shrink-0`}>
          <EndingCanvas ending={result.ending} label={copy.scene} />
        </div>
        <div className="flex flex-1 flex-col gap-3 py-4">
          <CardHeader>
            {outcome.isRecord && (
              <p
                role="status"
                className="w-fit rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground"
              >
                {recordLabel}
              </p>
            )}
            <CardTitle className="text-xl">{copy.title}</CardTitle>
            <CardDescription>{copy.caption}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1.5">
            <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">이번 점수</dt>
              <dd className="text-right font-heading text-2xl font-bold">{fmt(result.score)}</dd>
              <dt className="text-muted-foreground">최고 점수</dt>
              <dd className="text-right font-medium">{fmt(outcome.best)}</dd>
            </dl>
            {!result.arrived && (
              <p className="text-xs text-muted-foreground">
                {ACTS[result.act].label}에서 쓰러졌습니다. 집까지 {percent}% 왔습니다.
              </p>
            )}
          </CardContent>
          <CardFooter>
            <Button
              ref={ref}
              size="lg"
              className="h-11 w-full text-base"
              disabled={!ready}
              onClick={onRestart}
            >
              다시 달리기
            </Button>
          </CardFooter>
        </div>
      </Card>
    </div>
  );
}
