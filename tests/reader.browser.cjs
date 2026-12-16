// Run against a local server with Playwright and Chromium. No remote data required.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1300, height: 800 } });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.FORKED_URL || "http://127.0.0.1:3000/");
    await p.click(".enter");
    await p.waitForSelector("#board img");
    const key = (k) => p.keyboard.press(k);
    const click = (s) => p.click(s);
    const snapshot = () =>
      p.evaluate(() => ({
        top: document.querySelector("#moves").scrollTop,
        height: document.querySelector("#moves").clientHeight,
        rankHeights: [...document.querySelectorAll("#board button")]
          .filter((_, i) => i % 8 === 0)
          .map((x) => x.getBoundingClientRect().height),
        current: document.querySelector("#moves .chosen")?.textContent.trim(),
        visible: [...document.querySelectorAll("#moves .chosen")].every(
          (el) => {
            const a = el.getBoundingClientRect(),
              b = el.closest("#moves").getBoundingClientRect();
            return a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
          },
        ),
        moving: document
          .querySelector("#board")
          .getAnimations({ subtree: true }).length,
        arrows: document.querySelectorAll("#board svg").length,
      }));
    const original = await snapshot();
    const row = await p.locator("#moves button").first().elementHandle();
    let top = 0;
    for (let i = 0; i < 16; i++) {
      await key("ArrowRight");
      const s = await snapshot();
      assert(s.visible && s.top >= top, "forward scroll should be monotonic");
      assert.equal(s.height, original.height);
      top = s.top;
    }
    assert(await row.evaluate((el) => el.isConnected));
    for (let i = 0; i < 17; i++) {
      await key("ArrowLeft");
      const s = await snapshot();
      assert(s.visible && s.top <= top, "backward scroll should be monotonic");
      top = s.top;
    }
    await click('[title="Reset position"]');
    await p.keyboard.down("ArrowRight");
    await p.keyboard.down("ArrowRight");
    await p.keyboard.up("ArrowRight");
    assert.equal((await snapshot()).moving, 0);
    await click("#hint");
    assert.equal((await snapshot()).arrows, 1);
    await click("#hint");
    assert.equal((await snapshot()).arrows, 0);
    await click("nav >> text=Practice");
    await p.waitForFunction(() =>
      document.querySelector("#note").innerText.includes("Your move"),
    );
    const tile = await p.locator("[data-s=b5]").elementHandle();
    await click("#note .cta");
    await click("#note .cta");
    const h = await snapshot();
    assert.deepEqual(h.rankHeights, original.rankHeights);
    assert.equal(h.moving, 0);
    assert.equal(h.arrows, 1);
    assert(await tile.evaluate((el) => el.isConnected));
    assert.equal(await p.evaluate(() => db.log[0].count), 1);
    await click("[data-s=b5]");
    await click("[data-s=a4]");
    assert.equal((await snapshot()).current, "Ba4");
    assert.equal((await snapshot()).arrows, 0);
    await p.waitForFunction(() =>
      document.querySelector("#note").innerText.includes("Your move"),
    );
    await click("#note .cta");
    await click('[title="Flip board"]');
    await p.waitForTimeout(520);
    assert.equal((await snapshot()).arrows, 1);
    await click("[data-s=e1]");
    await click("[data-s=g1]");
    assert.equal((await snapshot()).current, "O-O");
    await click("nav >> text=Study");
    await click('[title="Start"]');
    await click('[title="Autoplay"]');
    await click("#hint");
    await p.waitForTimeout(1450);
    assert.equal((await snapshot()).arrows, 1);
    assert.equal((await snapshot()).current, undefined);
    await p.setViewportSize({ width: 375, height: 812 });
    await click("nav >> text=Practice");
    await p.waitForFunction(() =>
      document.querySelector("#note").innerText.includes("Your move"),
    );
    const mobile = await snapshot();
    await click("#note .cta");
    assert.deepEqual((await snapshot()).rankHeights, mobile.rankHeights);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    assert.deepEqual(errors, []);
    console.log("Reader regression checks passed");
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
