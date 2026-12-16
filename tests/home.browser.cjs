const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1340, height: 830 } }),
      url = process.env.FORKED_URL || "http://127.0.0.1:3000/";
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(11000);
    await p.goto(url);
    await p.waitForSelector("#miniBoard span");
    assert.equal(await p.locator("#miniBoard span").count(), 64);
    await p.setViewportSize({ width: 375, height: 812 });
    assert.match(await p.innerText(".enter"), /Start studying/);
    const check = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await check();
    await p.click('a[href="#/library"]');
    await p.waitForSelector("#bookList .jacket");
    await p.fill("#findBook", "fabiano");
    await check();
    await p.selectOption("#bySide", "black");
    assert.equal(await p.locator("#bookList button").count(), 0);
    await p.selectOption("#bySide", "white");
    await p.click("#bookList .jacket");
    await p.waitForSelector(".enter");
    await p.click(".enter");
    await p.waitForSelector("#board img");
    await p.keyboard.press("ArrowRight");
    const pos = await p.evaluate(() => game.fen());
    await p.click("#back");
    await p.waitForSelector("#positionCard");
    await p.click("#positionCard");
    await p.waitForSelector("#board img");
    assert.equal(await p.evaluate(() => game.fen()), pos);
    await p.evaluate(() =>
      localStorage.setItem(
        prefix + ".review",
        JSON.stringify({
          cards: { "0-0": { level: 0, due: 1, at: 8 } },
          log: [],
        }),
      ),
    );
    await p.goto(url + "#/train");
    await p.waitForSelector("#sessions button");
    await check();
    await p
      .locator("#sessions button")
      .filter({ hasText: "Due now" })
      .first()
      .click();
    await p.waitForSelector("#board img");
    assert(await p.evaluate(() => practice && n === 8));
    await p.evaluate(() =>
      localStorage.setItem(
        prefix + ".done",
        JSON.stringify(
          Object.fromEntries(
            data.flatMap((ch, i) =>
              ch.lines.map((_, j) => [i + "-" + j, true]),
            ),
          ),
        ),
      ),
    );
    await p.click("#back");
    await p.waitForSelector("#dueNow");
    assert.match(await p.innerText("#countDone"), /95 .*Complete/);
    await p.click('a[href="#/library"]');
    await p.selectOption("#byProgress", "Completed");
    assert.equal(await p.locator("#bookList button").count(), 1);
    assert.deepEqual(errors, []);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})();
