import { drawScene } from "@/lib/game/art/cover";

export type SceneName = "cover" | "cut1" | "cut2" | "cut3";

const round = Math.round;

/** 표지와 이야기 컷을 캔버스 하나에 그린다. 화면 비율에 맞춰 도트 격자를 정하고 정수 배율로 키운다. */
export class SceneRenderer {
  private ctx: CanvasRenderingContext2D;
  private low: HTMLCanvasElement | null = null;
  private key = "";

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas 2d 컨텍스트를 만들 수 없습니다");
    this.ctx = ctx;
  }

  /** t는 장면이 시작된 뒤 지난 초 */
  draw(scene: SceneName, t: number) {
    const r = this.canvas.getBoundingClientRect();
    if (r.width <= 4 || r.height <= 4) return;
    const q = r.width / r.height;
    const port = q < 1.45;
    const H = port ? round(Math.max(300, 180 / q)) : 180;
    const W = round(H * q);
    const ds = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.ceil(Math.max((r.width * ds) / W, (r.height * ds) / H) - 0.02));
    const key = `${W}x${H}x${k}`;
    if (key !== this.key || !this.low) {
      this.key = key;
      this.canvas.width = W * k;
      this.canvas.height = H * k;
      this.low = document.createElement("canvas");
      this.low.width = W;
      this.low.height = H;
    }
    const lc = this.low.getContext("2d")!;
    lc.imageSmoothingEnabled = false;
    const f = { w: W, h: H, c: lc, cv: this.low };
    if (scene === "cover") {
      drawScene("cover", f, t, { stack: port });
    } else {
      // 아래쪽 띠는 글자와 버튼이 올라가는 자리라 그림은 그 위까지만 그린다.
      const cap = port ? Math.max(78, round(H * 0.25)) : 46;
      lc.fillStyle = "#14102a";
      lc.fillRect(0, 0, W, H);
      lc.save();
      lc.beginPath();
      lc.rect(0, 0, W, H - cap);
      lc.clip();
      drawScene(scene, { ...f, h: H - cap }, t, { stack: port });
      lc.restore();
      lc.fillStyle = "#fff6e0";
      lc.fillRect(0, H - cap, W, 1);
    }
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.low, 0, 0, this.canvas.width, this.canvas.height);
  }
}
