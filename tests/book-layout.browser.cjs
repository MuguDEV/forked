const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { buildBook } = require("../scripts/build-book.cjs");
const path = require("node:path");
const fs = require("node:fs");
const {
  encodeBookArchive,
  decodeBookArchive,
} = require("../scripts/check.cjs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = process.env.FORKED_URL || "http://127.0.0.1:3000/";
    await p.goto(url + "#/promotion-workshop/why-rook");
    await p
      .getByRole("status")
      .filter({ hasText: "Import the linked book" })
      .waitFor();
    await p.click("#importLibrary");
    const book = buildBook(path.join(__dirname, "../sdk/examples/endgame"));
    const [piece, arrow] = [
      { mode: "piece", question: "Select the white king", answers: [["c6"]] },
      {
        mode: "arrow",
        question: "Show the pawn advance",
        answers: [["c7", "c8"]],
      },
    ].map((task) => ({
      component: "board-task",
      position: "promotion-square",
      feedback: "That is the target.",
      ...task,
    }));
    book.sections[0].lessons[1].blocks.push(piece, arrow);
    await p.setInputFiles("#upload", {
      name: "example.forked",
      mimeType: "application/zip",
      buffer: Buffer.from(encodeBookArchive(book)),
    });
    await p.click("#importForm .cta");
    await p.waitForSelector(".book-diagram img");
    await p.getByRole("button", { name: "Next move", exact: true }).click();
    await p.getByAltText("White rook c8").waitFor();
    await p.getByText(/The rook controls a8/).waitFor();
    assert.equal(await p.locator(".book-walkthrough-arrow").count(), 2);
    await p.getByLabel("Jump to move").selectOption("2");
    await p.getByAltText("Black king a6").waitFor();
    assert.equal(await p.locator(".book-walkthrough-arrow").count(), 0);
    await p
      .getByRole("group", { name: /Guided chessboard/ })
      .press("ArrowLeft");
    await p.getByAltText("Black king a7").waitFor();
    await p.getByText(/The rook controls a8/).waitFor();

    await p.getByRole("button", { name: "Mark complete" }).click();
    await p.getByRole("link", { name: "Next lesson" }).click();
    assert(p.url().endsWith("#/promotion-workshop/test-yourself"));
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await p.getByRole("button", { name: "Copy lesson link" }).click();
    await p.getByRole("button", { name: "Link copied" }).waitFor();
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      p.url(),
    );
    await p.goBack();
    await p
      .getByRole("heading", { name: "Leave a square for the king" })
      .waitFor();
    await p.goForward();
    await p.getByRole("heading", { name: "Choose the promotion" }).waitFor();
    assert.equal(await p.locator(".book-contents").getAttribute("open"), null);
    await p.locator(".book-contents summary").click();
    assert.equal(
      await p.locator('.book-navigation [aria-current="step"]').textContent(),
      "Choose the promotion",
    );
    await p
      .locator(".book-component-quiz")
      .getByRole("button", { name: "a6", exact: true })
      .click();
    await p.getByRole("status").filter({ hasText: "leaves a6" }).waitFor();
    const task = p.locator(".book-component-board-task").nth(0);
    await task.getByRole("button", { name: "Hint", exact: true }).click();
    await task.getByRole("status").filter({ hasText: "next to a7" }).waitFor();
    await task.getByRole("button", { name: "b7", exact: true }).click();
    await task.getByRole("button", { name: "Check answer" }).click();
    await task.getByRole("status").filter({ hasText: "Try again" }).waitFor();
    await task.getByRole("button", { name: "b6", exact: true }).click();
    await task.getByRole("button", { name: "Check answer" }).click();
    await task.getByRole("status").filter({ hasText: "Correct." }).waitFor();
    for (const [index, squares] of [
      [1, ["c6 White king"]],
      [2, ["c7 White pawn", "c8"]],
    ]) {
      const activity = p.locator(".book-component-board-task").nth(index);
      for (const square of squares)
        await activity
          .getByRole("button", { name: square, exact: true })
          .click();
      if (index === 2)
        await activity
          .locator(".book-task-arrow")
          .waitFor({ state: "visible" });
      await activity.getByRole("button", { name: "Check answer" }).click();
      await activity
        .getByRole("status")
        .filter({ hasText: "Correct." })
        .waitFor();
    }
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.getByRole("button", { name: "Export .forked", exact: true }).click(),
    ]);
    assert.equal(download.suggestedFilename(), book.id + ".forked");
    assert.equal(
      decodeBookArchive(fs.readFileSync(await download.path())).sections[0]
        .lessons.length,
      2,
    );
    await p.getByRole("button", { name: "Play the move" }).click();
    await p.locator("#exercise [data-square=c7]").click();
    await p.locator("#exercise [data-square=c8]").click();
    await p.getByRole("button", { name: "rook", exact: true }).click();
    assert.equal(await p.locator("#exerciseTurn").textContent(), "Solved");
    await p.keyboard.press("Escape");
    await p.reload();
    await p.getByRole("heading", { name: "Choose the promotion" }).waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1300, height: 850 });
    await p.waitForFunction(
      () => document.querySelector(".book-contents").open,
    );
    await p.goto(url + "#/promotion-workshop/removed");
    await p.getByRole("status").filter({ hasText: "unavailable" }).waitFor();
    await p.getByRole("heading", { name: "Choose the promotion" }).waitFor();
    await p.getByRole("link", { name: "Library" }).click();
    await p.getByText("In progress · 1 / 2 lessons").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Layout book import, playback, quiz, promotion and resume passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
