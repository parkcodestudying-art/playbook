import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";

/** 표지와 이야기 컷의 도트 버튼. 클립에 잘리는 윤곽선은 바깥 요소가 그린다. */
export function PixelButton(props: Omit<ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <span className="pixel-outline has-focus-visible:pixel-outline-focus">
      <Button variant="pixel" size="pixel" {...props} />
    </span>
  );
}

export function SkipButton(props: Omit<ComponentProps<typeof Button>, "variant" | "size">) {
  return <Button variant="pixel-dark" size="pixel-sm" {...props} />;
}
