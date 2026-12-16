const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
    const url = process.env.FORKED_URL || "http://127.0.0.1:3000/";
    await p.goto(url);
    await p.click(".enter");
    await p.waitForSelector("#board img");
    await p.click("#mark");
    await p.evaluate(() => {
      const book = structuredClone(catalog[0]);
      book.id = "local-test";
      book.title = "Local study";
      book.games = [];
      book.exercises = [];
      book.chapters = book.chapters.slice(0, 1);
      book.chapters[0].lines = [
        {
          id: "local-line",
          moves: ["Nf3", "Nc6", "e4", "e5", "Bb5", "d6", "O-O"],
        },
      ];
      localStorage.setItem(libraryKey, JSON.stringify([validate(book)]));
    });
    await p.goto(url + "#/repertoire");
    await p.waitForSelector("#repBoard img");
    assert.match(await p.innerText("#positionStatus"), /2 books/);
    await p.click("#theme");
    await p.click("#repTabs button:nth-child(2)");
    assert.equal(await p.locator(".repSource").count(), 1);
    await p.click('button:has-text("Compare")');
    const group = p
      .locator(".repGroup")
      .filter({ has: p.getByRole("button", { name: "d6 →", exact: true }) });
    await group.locator("button[aria-expanded]").click();
    await group
      .locator("section")
      .filter({ hasText: "Local study" })
      .locator('button:has-text("+ Path")')
      .click();
    await p.click('button:has-text("Mark done")');
    assert.match(await p.innerText("#repResults"), /1 \/ 1 completed/);
    await p.click(".repSource");
    await p.waitForSelector("#board img");
    assert(
      await p.evaluate(
        () =>
          active.id === "local-test" && n === 5 && game.history()[0] === "Nf3",
      ),
    );
    assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
    await p.setViewportSize({ width: 375, height: 812 });
    await p.goto(url + "#/repertoire");
    await p.click("#repTabs button:nth-child(3)");
    assert.match(await p.innerText("#repResults"), /1 \/ 1 completed/);
    for (const q of [
      "1.e4 e5 2.Nf3 Nc6 3.Bb5",
      "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
    ]) {
      await p.fill("#positionQuery", q);
      await p.click("#findPosition button");
      assert.match(await p.innerText("#positionStatus"), /2 books/);
    }
    await p.click(".repGroup button:first-child");
    await p.click("#repPrev");
    await p.fill("#positionQuery", "bad move");
    await p.click("#findPosition button");
    assert.match(await p.innerText("#positionStatus"), /Check the move/);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log("Repertoire, transpositions, paths and theme passed");
  } finally {
    await b.close();
  }
})();
