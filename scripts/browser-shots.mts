// The real browser behind `takeShot` in scripts/project-pictures.mts: one
// headless Chromium that takes still, repeatable shots of live sites.
//
// A shot is meant to come out the same twice in a row on an unchanged site,
// so before it is taken:
//   - animations and transitions are switched off (they jump to their end),
//     smooth scrolling too, and videos stand still on their first frame;
//   - the page has loaded, the network has gone quiet (or 15 s have passed),
//     the fonts are ready and the pictures in it have arrived;
//   - what the recipe hides (cookie banners, chat bubbles …) is taken away.
import { chromium } from "@playwright/test";
import type { ShotRequest } from "./project-pictures.mts";

/** Switches off everything that moves. Injected before the page's own CSS runs. */
const STILL = `
*, *::before, *::after {
  animation-duration: 0s !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0s !important;
  transition-delay: 0s !important;
  scroll-behavior: auto !important;
  caret-color: transparent !important;
}`;

export type ShotBrowser = {
  takeShot: (request: ShotRequest) => Promise<Buffer>;
  close: () => Promise<void>;
};

/** Starts the browser. Call `close` when every shot is taken. */
export async function openShotBrowser(): Promise<ShotBrowser> {
  const proxy = process.env.HTTPS_PROXY;
  const browser = await chromium.launch(
    proxy ? { proxy: { server: proxy } } : {},
  );

  async function takeShot({
    url,
    window: viewport,
    scale,
    scrollY,
    hide,
  }: ShotRequest) {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: scale,
    });
    try {
      const page = await context.newPage();
      const css =
        STILL +
        (hide.length
          ? `\n${hide.join(",\n")} { display: none !important; }`
          : "");
      await page.addInitScript((css: string) => {
        const add = () => {
          const style = document.createElement("style");
          style.textContent = css;
          document.documentElement.append(style);
        };
        if (document.documentElement) add();
        else document.addEventListener("DOMContentLoaded", add);
      }, css);

      await page.goto(url, { waitUntil: "load", timeout: 45_000 });
      await page
        .waitForLoadState("networkidle", { timeout: 15_000 })
        .catch(() => {});
      await page.evaluate(async (y: number) => {
        await document.fonts.ready;
        for (const video of document.querySelectorAll("video")) {
          video.pause();
          video.currentTime = 0;
        }
        window.scrollTo(0, y);
      }, scrollY);
      await page
        .waitForFunction(
          () => [...document.images].every((image) => image.complete),
          null,
          { timeout: 10_000 },
        )
        .catch(() => {});
      // Lets what the scroll set off (sticky headers, lazy pictures) settle.
      await page.waitForTimeout(1_000);
      return await page.screenshot({
        animations: "disabled",
        caret: "hide",
        scale: "device",
      });
    } finally {
      await context.close();
    }
  }

  return { takeShot, close: () => browser.close() };
}
