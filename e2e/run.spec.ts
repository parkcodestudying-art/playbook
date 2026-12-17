import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 844, height: 390 } });

test("시작 화면에서 출발해 일시정지와 재개를 거쳐 결과 화면까지 간다", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");

  await expect(page).toHaveTitle("퇴근길 러너");
  await expect(page.getByRole("heading", { level: 1, name: "퇴근길 러너" })).toBeVisible();

  await page.getByRole("button", { name: "눌러서 출발" }).click();
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();

  // 일시정지하면 시간이 흘러도 달리기가 진행되지 않고, 재개하면 3, 2, 1을 센 뒤 이어진다.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "일시정지" })).toBeVisible();
  await page.clock.runFor(5_000);
  await expect(page.getByRole("dialog", { name: "일시정지" })).toBeVisible();

  await page.getByRole("button", { name: "계속하기" }).click();
  await expect(page.getByRole("status", { name: "3초 뒤에 이어집니다" })).toBeVisible();
  await page.clock.runFor(3_500);
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();

  // 아무것도 누르지 않으면 체력이 다 닳아 결과 화면이 나온다.
  await page.clock.runFor(60_000);
  const result = page.getByRole("dialog", { name: /결과$/ });
  await expect(result).toBeVisible();
  await expect(result.getByText("이번 점수")).toBeVisible();

  // 결과가 뜬 직후에는 실수로 다시 시작하지 않도록 잠시 잠겨 있다가 풀린다.
  await page.clock.runFor(1_500);
  await expect(result.getByRole("button", { name: "다시 달리기" })).toBeEnabled();
  await result.getByRole("button", { name: "다시 달리기" }).click();
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();
});

test("최고 점수는 새로 고쳐도 남는다", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");

  await page.getByRole("button", { name: "눌러서 출발" }).click();
  await page.clock.runFor(60_000);
  await expect(page.getByRole("dialog", { name: /결과$/ })).toBeVisible();

  await page.reload();
  await expect(page.getByText(/^최고 점수 \d/)).toBeVisible();
});
