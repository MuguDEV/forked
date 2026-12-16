const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await b.newPage({ viewport: { width: 1300, height: 850 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7000);
    await p.goto(process.env.FORKED_URL || "http://127.0.0.1:3000/");
    await p.click("#homeSkills button");
    const pick = (id) => p.selectOption("#exercisePick", id);
    const move = async (from, to) => {
      for (const s of [from, to]) await p.click('[data-square="' + s + '"]');
    };
    const solved = async () =>
      assert.equal(await p.textContent("#exerciseTurn"), "Solved");
    await p.click("#choices button");
    assert.match(await p.innerText("#response"), /a6/);
    await p.locator("#choices button").nth(1).click();
    await move("c2", "b3");
    await solved();
    await p.click("#nextSkill");
    await p.click("#choices button");
    await move("d1", "d2");
    await solved();
    await pick("bishop-check");
    await p.click("#clue");
    assert.match(await p.innerText("#response"), /f7/);
    await move("f3", "d4");
    assert.match(await p.innerText("#response"), /legal/);
    await move("b3", "f7");
    await p.click("#retry");
    await p.waitForTimeout(600);
    assert.equal(await p.innerText("#exerciseMoves"), "");
    await move("b3", "f7");
    await p.waitForTimeout(700);
    await move("f3", "e5");
    await solved();
    await pick("checking-route");
    await move("f7", "e8");
    await p.waitForTimeout(700);
    await move("e8", "h5");
    await p.waitForTimeout(700);
    await move("g5", "g6");
    await solved();
    await p.click("#previousPly");
    assert.match(await p.innerText("#plyCount"), /4 \/ 5/);
    await p.click("#followingPly");
    assert.match(await p.innerText("#exerciseMoves"), /g6/);
    await p.setViewportSize({ width: 375, height: 812 });
    await pick("loose-pawn");
    await move("d2", "b4");
    await p.waitForTimeout(700);
    await move("e4", "f5");
    await solved();
    await pick("rook-promotion");
    await move("c7", "c8");
    await p.click("#choices button:has-text('queen')");
    assert.match(await p.innerText("#response"), /stalemate/);
    await move("c7", "c8");
    await p.click("#choices button:has-text('rook')");
    await solved();
    assert(
      await p.evaluate(
        () =>
          document.querySelector("#exercise").scrollWidth <=
          document.querySelector("#exercise").clientWidth,
      ),
    );
    await p.keyboard.press("Escape");
    await p.reload();
    assert.equal(
      await p
        .locator("#homeSkills small")
        .allTextContents()
        .then((v) => v.filter((t) => t === "2 / 2 solved").length),
      3,
    );
    await p.click('a[href="#/train"]');
    await p.click("#trainSkills button");
    assert.equal(await p.locator("#exerciseBoard button").count(), 64);
    assert.deepEqual(errors, []);
    console.log("All six exercises passed");
  } finally {
    await b.close();
  }
})();
