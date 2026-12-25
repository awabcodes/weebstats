import { expect, test } from "@playwright/test";

test("from username to Replay, with a backup along the way", async ({ page, request }) => {
  await page.goto("/");
  const username = page.getByLabel("MyAnimeList username");
  await username.fill("privatelist");
  await page.getByRole("button", { name: "Read my list" }).click();
  await expect(page.getByText(/probably private/)).toBeVisible();

  await username.fill("tester");
  await page.getByRole("button", { name: "Read my list" }).click();
  await expect(page).toHaveURL(/\/tester$/);
  await expect(page.getByText("1 finished show with no finish date")).toBeVisible();

  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByText("1 new, 0 changed, 0 removed")).toBeVisible();

  await page.getByRole("link", { name: "Backups" }).click();
  await expect(page.getByRole("heading", { name: "16 shows backed up" })).toBeVisible();
  await expect(page.getByRole("link", { name: "MAL XML" })).toHaveCount(2);
  const xml = await request.get("/tester/export/latest?format=xml");
  expect(await xml.text()).toContain("<user_total_anime>16</user_total_anime>");

  await page.getByRole("link", { name: "List", exact: true }).click();
  await page.getByLabel("Status").selectOption("watching");
  await expect(page.getByRole("status").filter({ hasText: /^1 show$/ })).toBeVisible();

  await page.goto("/tester/replay/2024");
  await expect(page.getByRole("heading", { name: "2024", exact: true })).toBeVisible();
  const again = page.getByRole("button", { name: "Watch again" });
  await expect(again).not.toBeInViewport();
  await page.mouse.move(600, 400);
  for (let i = 0; i < 20 && !(await page.getByRole("button", { name: /^Slide/ }).last().getAttribute("aria-current")); i++) {
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(400);
  }
  await expect(again).toBeInViewport();
  await expect(page.getByText("aren't named")).toBeVisible(); // Test Show 3 is adult
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/tester\/replay$/);

  await page.getByRole("link", { name: "Versus" }).click();
  await page.getByLabel("Their MyAnimeList username").fill("privatelist");
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByText(/probably private/)).toBeVisible();
  await page.getByLabel("Their MyAnimeList username").fill("nemesis");
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page).toHaveURL(/\/tester\/versus\/nemesis$/);
  await expect(page.getByText("Natural opposites")).toBeVisible();
  await expect(page.getByText("Test Show 20", { exact: true })).toBeVisible(); // only nemesis has seen it
  await expect(page.getByText("Test Show 3", { exact: true })).toHaveCount(0); // adult
  const versus = await request.get("/tester/versus/nemesis/card");
  expect(versus.headers()["content-type"]).toBe("image/png");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByRole("button", { name: "Update" })).toBeEnabled();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page).toHaveURL(/\/tester\/versus$/);
  expect((await request.get("/tester/versus/nemesis")).status()).toBe(404);

  const card = await request.get("/tester/card/year?year=2024");
  expect(card.headers()["content-type"]).toBe("image/png");
  expect((await request.get("/nobody")).status()).toBe(404);
});

test("no page scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  for (const path of ["/", "/demo", "/demo/charts", "/demo/list", "/demo/share", "/demo/replay", "/demo/backups", "/demo/versus", "/demo/versus/rival"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
  }
});

test("the password covers pages, exports and cards", async ({ request }) => {
  const at = (p: string, password?: string) =>
    request.get(`http://localhost:4311${p}`, password ? { headers: { Authorization: `Basic ${Buffer.from(`me:${password}`).toString("base64")}` } } : {});
  for (const p of ["/", "/demo", "/demo/card/stats", "/demo/versus/rival/card", "/tester/export/latest"]) expect((await at(p)).status(), p).toBe(401);
  expect((await at("/", "wrong")).status()).toBe(401);
  expect((await at("/", "hunter2")).status()).toBe(200);
});
