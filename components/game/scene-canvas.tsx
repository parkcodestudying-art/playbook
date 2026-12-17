"use client";

import { useLayoutEffect, useRef } from "react";

import { SceneRenderer, type SceneName } from "@/lib/game/cover-renderer";

/** 화면을 가득 채우는 표지나 이야기 컷 그림. 장면이 바뀌면 움직임을 처음부터 다시 시작한다. */
export function SceneCanvas({ scene, label }: { scene: SceneName; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new SceneRenderer(canvas);
    const t0 = performance.now();
    let raf = 0;
    const loop = () => {
      renderer.draw(scene, (performance.now() - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    // 첫 화면부터 그림이 보이도록 그리기 전에 한 장을 먼저 그린다.
    renderer.draw(scene, 0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 block size-full" />;
}
