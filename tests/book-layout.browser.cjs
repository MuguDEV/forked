const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { buildBook } = require("../scripts/build-book.cjs");
const path = require("node:path");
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
    await p.goto(url + "#/library");
    await p.click("#importLibrary");
    const book = buildBook(path.join(__dirname, "../sdk/examples/endgame"));
    await p.setInputFiles("#upload", {
      name: "example.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(book)),
    });
    await p.click("#importForm .cta");
    await p.waitForSelector(".book-diagram img");
    await p.getByRole("button", { name: "Next move", exact: true }).click();
    await p.getByAltText("White rook c8").waitFor();
    await p.getByRole("button", { name: "Mark complete" }).click();
    await p.getByRole("button", { name: "Next lesson" }).click();
    await p.getByRole("button", { name: "a6", exact: true }).click();
    await p.getByRole("status").filter({ hasText: "leaves a6" }).waitFor();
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
