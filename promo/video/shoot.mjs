// Captures real screenshots of the live app for the demo video.
// Opens a temporary exhibition, walks the museum, then takes the temporary show down.
import { chromium } from "playwright";

const BASE = "https://retrospective-2026.netlify.app";
const DEMO = "/x/sam-rivera-2026-8c9653";
const OUT = "public/shots";

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const shot = async (name, opts = {}) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${name}.png`, ...opts });
  console.log("shot", name);
};
const tidy = () =>
  page
    .addStyleTag({
      content:
        "[id*=netlify-badge], .netlify-badge, iframe[title*=Netlify] { display:none !important } .wall { scroll-padding-left: max(28px, calc((100vw - 1180px) / 2 + 28px)); }",
    })
    .catch(() => {});
const scrollTo = (sel, offset = 24) =>
  page.evaluate(([s, o]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + window.scrollY - o), [sel, offset]);

// Lobby.
await page.goto(BASE + "/");
await page.waitForSelector(".show-card");
await page.waitForSelector(".thread");
await tidy();
await shot("lobby");
await scrollTo(".section-head");
await shot("lobby-shows");
await scrollTo(".wing");
await shot("lobby-wing");

// Create a temporary show from the sample year.
await page.goto(BASE + "/new");
await tidy();
await page.fill('input[placeholder="Sam Rivera"]', "Jules Okafor");
await page.click("button.link:has-text('Use a sample year')");
await shot("create");
await scrollTo(".moments", 120);
await shot("create-moments");
await page.click("button.btn:has-text('Open my exhibition')");
await page.waitForTimeout(3600);
await shot("hanging");
await page.waitForURL(/\/x\//, { timeout: 90000 });
await page.waitForSelector(".ex-title", { timeout: 30000 });
const slug = page.url().split("/x/")[1].split(/[?#]/)[0];
const key = await page.evaluate((s) => localStorage.getItem(`retro:key:${s}`), slug);
await tidy();
await page.waitForSelector(".owner");
await shot("opening");
await scrollTo(".room");
await shot("new-room");

// Walk the demo show.
await page.goto(BASE + DEMO);
await page.waitForSelector(".ex-title");
await tidy();
await shot("entrance");
await scrollTo(".wall-text", 40);
await shot("walltext");
const rooms = await page.locator(".room").count();
for (let i = 0; i < Math.min(rooms, 3); i++) {
  await page.evaluate((k) => {
    const r = document.querySelectorAll(".room")[k];
    window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 10);
  }, i);
  await shot(`room${i + 1}`);
}
// Centerpiece close-up.
await page.evaluate(() => {
  const c = document.querySelector(".piece.center");
  c.scrollIntoView({ block: "center", inline: "center" });
});
await shot("centerpiece");

// Guestbook: sign a note on the temporary show (it gets deleted below).
await page.goto(`${BASE}/x/${slug}`);
await page.waitForSelector(".ex-title");
await tidy();
await page.locator(".piece button.link").first().click();
await page.waitForTimeout(900);
await page.fill(".sign textarea", "The bread loaf deserves its own room. Congratulations on the studio.");
await page.fill('.sign input[placeholder="Your name (optional)"]', "Noor");
await scrollTo(".guestbook");
await shot("guestbook-typed");
await page.click(".sign button.btn");
await page.waitForSelector(".note");
await page.waitForTimeout(600);
await shot("guestbook");

// Take the temporary show down.
const del = await page.evaluate(
  async ([s, k]) => (await fetch(`/api/exhibitions/${s}`, { method: "DELETE", headers: { "x-owner-key": k } })).status,
  [slug, key],
);
console.log("deleted", slug, del);
await browser.close();
