import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const host = process.env.HOST_URL || "http://localhost:3000",
  wk = !!process.env.WK;
const b = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--no-sandbox", "--disable-webgl"],
    });
const widths = [320, 375, 390, 430, 768],
  engine = wk ? "webkit" : "chromium";
const routes = [
  [
    "cybersecurity",
    "cloud-transformation",
    "automation",
    "data-analytics",
    "software-development",
    "system-integration",
  ],
  [
    "banking",
    "telecommunications",
    "retail",
    "aviation",
    "automotive",
    "public-sector",
  ],
];
const errors = [];
try {
  const p = await b.newPage({ hasTouch: true, isMobile: true });
  p.setDefaultTimeout(90000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 180));
  });
  const nav = p.locator("#primary-navigation");
  const ready = () => p.waitForSelector("header .early", { state: "detached" });
  const check = async () => {
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
  };
  async function open() {
    await ready();
    await p.tap("#menu");
    await p.waitForSelector("#menu[aria-expanded=true]");
    await p.waitForFunction(() => {
      const n = document.querySelector("nav"),
        r = n.getBoundingClientRect();
      return (
        Math.abs(r.right - innerWidth) < 1 &&
        r.width > innerWidth * 0.79 &&
        r.width < innerWidth * 0.87 &&
        n.contains(document.elementFromPoint(innerWidth * 0.6, 135))
      );
    });
  }
  async function closed() {
    await nav.waitFor({ state: "hidden" });
    await p.waitForSelector("#menu[aria-expanded=false]");
    assert(
      await p.evaluate(
        () =>
          getComputedStyle(document.documentElement).overflowY !== "hidden" &&
          document.querySelector(".drawer-backdrop").offsetHeight === 0,
      ),
    );
  }
  async function go(a, path) {
    assert.equal(await a.getAttribute("href"), path);
    await a.tap();
    await p.waitForURL(host + path);
    await closed();
    await check();
  }
  const viewport = (width) =>
    p.setViewportSize({ width, height: width === 320 ? 568 : 844 });
  await viewport(390);
  await p.goto(host);
  for (const width of widths) {
    await viewport(width);
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await open();
    await p.tap("#nav0");
    await p.waitForSelector("#category-0:visible");
    assert.equal(await p.locator("#category-0 a:visible").count(), 7);
    await p.tap("#nav1");
    await p.waitForSelector("#category-1:visible");
    assert.equal(await p.locator("#category-1 a:visible").count(), 7);
    assert(!(await p.isVisible("#category-0")));
    if (width === 390) {
      await p.waitForTimeout(450);
      await p.screenshot({ path: "/tmp/" + engine + "-drawer.png" });
    }
    await p.touchscreen.tap(10, 230);
    await closed();
    await open();
    await p.tap("#menu");
    await closed();
    await open();
    await p.keyboard.press("Escape");
    await closed();
    await open();
    await p.tap(".mobile-expert");
    await closed();
    await p.waitForFunction(
      () =>
        location.hash === "#consultation" &&
        Math.abs(
          document.querySelector("#consultation").getBoundingClientRect().top -
            document.querySelector("header").offsetHeight,
        ) < 6,
    );
    await check();
    console.log("drawer", width);
    await p.goto(host + "/");
    if (process.env.QUICK) break;
  }
  await viewport(390);
  let progress = () =>
    p
      .locator(".journey")
      .evaluate((n) => parseFloat(n.style.getPropertyValue("--travel")));
  await p.waitForFunction(
    () =>
      document.querySelector(".journey").style.getPropertyValue("--travel") ===
      "0",
  );
  for (const y of [0, 255, 0]) {
    await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
    await p.waitForTimeout(550);
    console.log("motion", y, await progress());
    assert(y ? (await progress()) > 0.2 : (await progress()) === 0);
    await p.screenshot({ path: "/tmp/" + engine + "-motion" + y + ".png" });
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const [k, section] of ["services", "industries"].entries()) {
    for (const [i, slug] of routes[k].entries()) {
      const width = widths[(i + k) % 5];
      await viewport(width);
      const path = "/" + section + "/" + slug;
      await open();
      await p.tap("#nav" + k);
      await go(p.locator('nav a[href="' + path + '"]'), path);
      await p.tap("header .logo");
      await p.waitForURL(host + "/");
      await ready();
      const row = p.locator("#" + section + " .row").nth(i);
      await row.locator("button").tap();
      await row.locator(".item-content:visible").waitFor();
      assert.equal(
        await row.locator("button").getAttribute("aria-expanded"),
        "true",
      );
      assert(await row.locator("p").isVisible());
      assert((await row.locator("li:visible").count()) >= 2);
      const img = row.locator("img");
      await img.scrollIntoViewIfNeeded();
      await p.waitForFunction(
        (sel) => document.querySelector(sel)?.naturalWidth > 0,
        "#item-" + (k * 6 + i) + " img",
      );
      await go(row.locator("a.more"), path);
      console.log(width, path, "drawer + home passed");
      if (process.env.QUICK) break;
    }
  }
  await check();
} finally {
  await b.close();
}
