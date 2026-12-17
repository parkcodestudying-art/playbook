"use client";

import { ArrowRightIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { PixelButton, SkipButton } from "@/components/game/pixel-button";
import { SceneCanvas } from "@/components/game/scene-canvas";
import type { SceneName } from "@/lib/game/cover-renderer";

const fmt = (n: number) => n.toLocaleString("ko-KR");


const TAG =
  "m-0 text-[22px] leading-[1.35] font-extrabold tracking-[-0.01em] break-keep [text-shadow:0_2px_0_rgb(0_0_0/.6),0_0_12px_rgb(0_0_0/.5)]";

const ARROW = (
  <ArrowRightIcon
    data-icon="inline-end"
    strokeWidth={2.6}
    className="size-[18px] transition-transform group-hover/button:translate-x-[3px]"
  />
);

export function CoverOverlay({ best, onStart }: { best: number; onStart: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="absolute inset-0 z-20 cursor-pointer overflow-hidden bg-zinc-950" onClick={onStart}
      onKeyDown={(e) => {
        // 키를 계속 누르고 있어도 한 번에 한 번만 처리한다.
        if (e.repeat) e.preventDefault();
      }}>
      <SceneCanvas
        scene="cover"
        label="노을 진 도시를 등지고 달려 나오는 주인공과 뒤쫓는 팀장, 부장, 고객사, 긴급 이슈"
      />
      <h1 className="sr-only">사팤 대탈출!</h1>
      <div
        className={`absolute bottom-[5%] left-[3.5%] isolate flex w-[38%] flex-col items-start gap-2.5 stacked:inset-x-0 stacked:bottom-5 stacked:left-0 stacked:w-auto stacked:items-center stacked:px-5 stacked:text-center squat:bottom-[4%] squat:gap-1.5 roomy:gap-4 stacked:before:absolute stacked:before:-inset-x-0 stacked:before:-top-[60px] stacked:before:-bottom-5 stacked:before:-z-10 stacked:before:bg-[linear-gradient(transparent,rgb(12_8_30/.85)_45%)] stacked:before:content-['']`}
      >
        <p className={`${TAG} squat:text-[17px] roomy:text-[28px]`}>오늘은 꼭, 집에 간다.</p>
        <div className={`flex flex-wrap items-center gap-3 stacked:flex-col stacked:gap-2.5`}>
          <PixelButton ref={ref}>
            탈출 시작
            {ARROW}
          </PixelButton>
          {/* 최고 점수는 서버가 그린 화면에 없으므로 자리를 미리 잡아 두고 값이 생기면 보여 준다. */}
          <p
            className={`m-0 rounded-[4px] bg-[rgb(18_16_42/.78)] px-3.5 py-1.5 text-sm leading-[1.4] font-medium whitespace-nowrap text-white roomy:text-lg ${best > 0 ? "" : "invisible"}`}
            aria-hidden={best <= 0}
          >
            최고 점수 {fmt(best)}
          </p>
        </div>
      </div>
    </div>
  );
}

const CUTS: { scene: SceneName; label: string; caption: string; button: string }[] = [
  {
    scene: "cut1",
    label: "저녁 여섯 시가 된 사무실에서 자리를 뜨려는 주인공",
    caption: "저녁 6시, LG 사이언스 파크의 퇴근 시간입니다.",
    button: "다음",
  },
  {
    scene: "cut2",
    label: "하나만 더, 한잔하지, 진짜 최종, 긴급을 외치며 주인공을 둘러싼 네 보스",
    caption: "그런데 오늘따라 다들 나를 찾습니다.",
    button: "다음",
  },
  {
    scene: "cut3",
    label: "LG 사이언스 파크, 한강, 고속도로, 집 근처를 달리는 주인공",
    caption: "잡히면 야근, 도착하면 퇴근. 사팤에서 집까지 달리세요!",
    button: "달리기",
  },
];

export const STORY_CUTS = CUTS.length;

export function StoryOverlay({
  cut,
  onNext,
  onSkip,
}: {
  cut: number;
  onNext: () => void;
  onSkip: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), [cut]);
  const c = CUTS[cut];
  return (
    <div className="absolute inset-0 z-20 cursor-pointer overflow-hidden bg-zinc-950" onClick={onNext}
      onKeyDown={(e) => {
        // 키를 계속 누르고 있어도 한 번에 한 번만 처리한다.
        if (e.repeat) e.preventDefault();
      }}>
      <SceneCanvas key={c.scene} scene={c.scene} label={c.label} />
      <div
        className={`absolute inset-x-0 bottom-0 flex h-[25.5%] items-center gap-6 px-[3.5%] stacked:h-1/4 stacked:grid stacked:grid-cols-[auto_auto] stacked:content-center stacked:justify-center stacked:gap-x-5 stacked:gap-y-3.5 stacked:px-5 stacked:text-center`}
      >
        <PixelButton ref={ref}>
          {c.button}
          {ARROW}
        </PixelButton>
        <p
          aria-live="polite"
          className={`${TAG} order-none flex-1 text-xl [text-shadow:none] stacked:order-first stacked:col-span-full stacked:flex-none squat:text-base roomy:text-[28px]`}
        >
          {c.caption}
        </p>
        <SkipButton
          className="shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
        >
          건너뛰기
        </SkipButton>
      </div>
    </div>
  );
}
