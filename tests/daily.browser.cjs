const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url =
      (process.env.FORKED_URL || "http://127.0.0.1:3000/") + "#/train";
    await p.goto(url);
    const click = (s) => p.click("#" + s);
    const state = () => p.evaluate(() => read(dailyKey));
    const answer = async () => {
      const m = await p.evaluate(() => {
        const item = read(dailyKey).session.items.find((i) => !i.result);
        const { move } = resolveDaily(catalog[0], item);
        return [move.from, move.to];
      });
      for (const s of m) await p.click('[data-square="' + s + '"]');
      await p.waitForSelector("#nextSkill:visible");
    };
    await p.selectOption("#daily select", "3");
    await click("startDaily");
    await click("clue");
    await click("clue");
    await click("retry");
    await p.reload();
    await p.waitForSelector("#startDaily");
    assert.match(await p.innerText("#startDaily"), /Resume/);
    await click("startDaily");
    await answer();
    assert.equal((await state()).session.items[0].result, "help");
    await p.reload();
    await click("startDaily");
    assert.match(await p.innerText("#exerciseType"), /2 \/ 3/);
    await click("dailySkip");
    await p.setViewportSize({ width: 375, height: 812 });
    await answer();
    await click("nextSkill");
    await p.waitForSelector("#dailySummary button");
    assert.equal(await p.locator("#dailySummary button").count(), 3);
    assert.match(
      await p.innerText("#dailySummary h3"),
      /1 first try · 1 assisted · 1 skipped/,
    );
    assert(
      await p.evaluate(() => {
        const key = packKey(catalog[0].id),
          db = read(key + ".review");
        return (
          Object.keys(db.cards).length === 2 &&
          db.log.length === 1 &&
          db.log[0].count === 1 &&
          Object.keys(read(key + ".done", {})).length === 0 &&
          document.documentElement.scrollWidth <= innerWidth
        );
      }),
    );
    await p.reload();
    await p.click("#dailySummary button");
    await p.waitForSelector("#board img");
    assert(await p.evaluate(() => n === 6 && l === 0 && c === 0));
    await p.clock.setFixedTime(new Date(Date.now() + 86400000));
    await p.goto(url);
    await p.waitForSelector("#startDaily");
    assert.equal(await p.locator(".dailyMetrics b").first().innerText(), "0");
    assert.equal(await p.locator(".dailyMetrics b").last().innerText(), "1");
    assert.equal(await p.locator("#dailySummary button").count(), 0);
    await click("startDaily");
    assert.match(await p.innerText("#exercisePrompt"), /Relearn/);
    for (const s of ["b5", "c4"]) await p.click('[data-square="' + s + '"]');
    assert.match(await p.innerText("#response"), /legal/);
    await answer();
    assert.equal((await state()).session.items[0].result, "help");
    await p.keyboard.press("Escape");
    await p.click("#trainSkills button");
    assert(await p.locator("#dailySkip").isHidden());
    assert(await p.locator("#exercisePick").isVisible());
    assert.deepEqual(errors, []);
    console.log("Daily training passed");
  } finally {
    await b.close();
  }
})();
