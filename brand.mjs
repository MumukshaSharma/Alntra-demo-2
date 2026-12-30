import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const host = process.env.HOST_URL || "http://localhost:3000";
const wk = process.env.WK === "1";
const engine = wk ? "webkit" : "chromium";
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--no-sandbox", "--disable-webgl"],
    });
const errors = [];
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 780 },
  });
  p.setDefaultTimeout(45000);
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 180));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  const menu = p.locator("#menu");
  const nav = p.locator("#primary-navigation");
  const expanded = async (open = true) => {
    await p.waitForSelector('#menu[aria-expanded="' + open + '"]', {
      state: "attached",
      timeout: 45000,
    });
    await nav.waitFor({ state: open ? "visible" : "hidden" });
  };
  const fit = async () => {
    const result = await p.evaluate(() => {
      const h = document.querySelector("header .wrap"),
        img = document.querySelector("header img"),
        logo = img.getBoundingClientRect(),
        cta = document
          .querySelector("header .wrap>.btn")
          .getBoundingClientRect(),
        menu = document.querySelector("#menu").getBoundingClientRect();
      return [
        document.documentElement.scrollWidth - innerWidth,
        h.offsetHeight,
        img.naturalWidth,
        Math.abs(logo.width / logo.height - 1280 / 291) < 0.02,
        logo.right <= cta.left + 1,
        menu.width === 0 ||
          (menu.width >= 44 &&
            menu.right <= innerWidth &&
            menu.left >= cta.right - 1),
      ];
    });
    assert.deepEqual(result, [
      0,
      await p.evaluate(() => (innerWidth <= 800 ? 70 : 86)),
      1280,
      true,
      true,
      true,
    ]);
  };
  for (const width of [320, 375, 390, 430, 768]) {
    console.log(engine, width);
    await p.setViewportSize({ width, height: width === 320 ? 568 : 812 });
    await p.emulateMedia({
      reducedMotion: width === 375 ? "reduce" : "no-preference",
    });
    await p.goto(host, { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(800);
    await fit();
    await menu.tap();
    await expanded();
    await p.waitForTimeout(450);
    assert(
      await nav.evaluate((n) => {
        const s = getComputedStyle(n),
          r = n.getBoundingClientRect();
        return (
          s.backdropFilter.includes("blur") &&
          s.backgroundColor.startsWith("rgba") &&
          getComputedStyle(n.querySelector("button")).color ===
            "rgb(255, 255, 255)" &&
          n.contains(document.elementFromPoint(r.width / 2, r.top + 40))
        );
      }),
    );
    await menu.tap();
    await expanded(false);
    await menu.tap({ position: { x: 5, y: 22 } });
    await expanded();
    await p.evaluate(() => document.activeElement.blur());
    await expanded();
    await p.tap("#nav0");
    await p.waitForSelector("#category-0:visible");
    assert.equal(await p.locator("#category-0 a").count(), 7);
    await p.waitForTimeout(650);
    assert(
      await p
        .locator("nav a:visible,nav button:visible")
        .evaluateAll((ns) =>
          ns.every((n) => n.offsetHeight >= 44),
        ),
    );
    await p.screenshot({ path: "/tmp/menu-" + engine + width + ".png" });
    await p.tap("#nav1");
    assert.equal(await p.locator("#category-0").isVisible(), false);
    await p.waitForSelector("#category-1:visible");
    assert.equal(await p.locator("#category-1 a").count(), 7);
    await p.keyboard.press("Escape");
    await expanded(false);
    assert(await menu.evaluate((el) => document.activeElement === el));
    await menu.tap();
    await expanded();
    await p.touchscreen.tap(8, await p.evaluate(() => innerHeight - 8));
    await expanded(false);
    for (const [i, path] of [
      [0, "/services/automation"],
      [1, "/industries/aviation"],
    ]) {
      await menu.tap();
      await expanded();
      await p.tap("#nav" + i);
      await p.tap('nav a[href="' + path + '"]');
      await p.waitForURL(host + path);
      await expanded(false);
      await fit();
    }
    await menu.tap();
    await p.tap(".mobile-expert");
    await p.waitForURL(host + "/#consultation");
    await expanded(false);
    await p.waitForFunction(
      () =>
        Math.abs(
          document.getElementById("consultation")?.getBoundingClientRect().top -
            70,
        ) < 5,
      null,
      { timeout: 45000 },
    );
    assert(
      await p.evaluate(
        () =>
          getComputedStyle(document.body).overflowY !== "hidden" && scrollY > 0,
      ),
    );
    await p.waitForTimeout(500);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await p.waitForFunction(() => scrollY === 0);
    await fit();
    await p.waitForTimeout(800);
    await p.screenshot({ path: "/tmp/mobile-" + engine + width + ".png" });
    console.log("passed", width, errors);
  }
  await p.close();
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    reducedMotion: "reduce",
  });
  desktop.on("pageerror", (e) => errors.push(e.message));
  desktop.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await desktop.goto(host + "/partners");
  await desktop.waitForTimeout(700);
  for (const width of [981, 1024, 1440]) {
    await desktop.setViewportSize({ width, height: 940 });
    assert(!(await desktop.locator("#menu").isVisible()));
    assert(await desktop.locator("nav").isVisible());
    assert(
      await desktop.evaluate(
        () =>
          document.documentElement.scrollWidth === innerWidth &&
          document.querySelector("header .wrap").offsetHeight === 86 &&
          document.querySelector(".logo").getBoundingClientRect().right <=
            document.querySelector("nav").getBoundingClientRect().left + 1,
      ),
    );
    await desktop.click("#nav0");
    await desktop.waitForSelector(".drop:visible");
    await desktop.keyboard.press("Escape");
    await desktop.waitForSelector(".drop:visible", { state: "hidden" });
  }
  await desktop.click(".footer-logo");
  await desktop.waitForURL(host + "/");
  console.log("desktop passed", engine, errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
