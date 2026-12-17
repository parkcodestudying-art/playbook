"use client";

import { useEffect, useRef } from "react";

import type { EndingId } from "@/lib/game/engine";
import { EndingRenderer } from "@/lib/game/renderer";

/** 엔딩 그림의 논리 크기. 4:3이라 결과 카드 안에서 어떤 폭에도 같은 구도로 보인다. */
const ENDING_W = 480;
const ENDING_H = 360;

export function EndingCanvas({ ending, label }: { ending: EndingId; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new EndingRenderer(canvas, ending);
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      if (r.width) renderer.resize(ENDING_W, r.width, (r.width * ENDING_H) / ENDING_W);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    let raf = 0;
    const loop = (now: number) => {
      renderer.draw(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [ending]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className="block aspect-[4/3] w-full bg-zinc-950"
    />
  );
}
