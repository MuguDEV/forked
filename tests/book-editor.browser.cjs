const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { buildBook } = require("../scripts/build-book.cjs");
const {
  encodeBookArchive,
  decodeBookArchive,
} = require("../scripts/check.cjs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1250, height: 820 } });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    const url = process.env.FORKED_URL || "http://127.0.0.1:3000/";
    await p.goto(url);
    await p.click("#toolmenu");
    await p.click("#openBookEditor");
    const editor = p.locator("#bookEditor");
    const book = buildBook("sdk/examples/endgame");
    await editor.getByLabel("Open .forked or JSON").setInputFiles({
      name: "sample.forked",
      mimeType: "application/zip",
      buffer: Buffer.from(encodeBookArchive(book)),
    });
    const preview = editor.locator(".book-editor-preview");
    await preview
      .getByRole("heading", { name: "Leave a square for the king" })
      .waitFor();
    await editor.getByLabel("Moves in SAN").fill("Qh8");
    await editor.getByRole("button", { name: "Apply changes" }).click();
    await editor
      .getByRole("status")
      .filter({ hasText: "Invalid move" })
      .waitFor();
    await editor.getByLabel("Moves in SAN").fill("c8=R Ka6");
    await editor.getByRole("button", { name: "Apply changes" }).click();
    await editor.getByRole("button", { name: "Edit walkthrough" }).click();
    await editor.getByLabel("Walkthrough move").selectOption("1");
    await editor
      .getByLabel("Step explanation")
      .fill("Watch the rook leave a6 free.");
    await editor.getByLabel("Highlighted squares").fill("a6 h8");
    await editor.getByLabel("Arrows (example a2-a4)").fill("a7-a6");
    await editor.getByRole("button", { name: "Apply changes" }).click();
    await preview.getByText(/Watch the rook leave a6 free/).waitFor();
    assert.equal(
      await preview.locator(".book-walkthrough-highlight").count(),
      2,
    );
    assert.equal(await preview.locator(".book-walkthrough-arrow").count(), 1);
    await editor.getByRole("button", { name: "Board settings" }).click();
    await editor.getByRole("button", { name: "Lesson settings" }).click();
    await editor.getByLabel("Lesson title").fill("Underpromotion lesson");
    await editor.getByLabel("Lesson layout").selectOption("stack");
    await editor.getByRole("button", { name: "Apply changes" }).click();
    await preview
      .getByRole("heading", { name: "Underpromotion lesson" })
      .waitFor();
    await editor.getByRole("button", { name: "Edit blocks" }).click();
    await editor
      .getByRole("button", { name: "Add block", exact: true })
      .click();
    await editor
      .getByLabel("Explanation", { exact: true })
      .fill("The rook leaves a6 open.");
    await editor.getByRole("button", { name: "Apply changes" }).click();
    await editor.getByRole("button", { name: "Block up" }).click();
    await editor.getByRole("button", { name: "Lesson down" }).click();
    await editor.getByLabel("Preview width").selectOption("narrow");
    assert.equal(
      await preview.evaluate((el) => el.getBoundingClientRect().width <= 360),
      true,
    );
    await editor.getByRole("button", { name: "Verify draft" }).click();
    await p.getByRole("heading", { name: "Book verification" }).waitFor();
    await p
      .locator("#layoutVerification")
      .getByRole("button", { name: "Close", exact: true })
      .click();
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      editor.getByRole("button", { name: "Export draft .forked" }).click(),
    ]);
    const next = decodeBookArchive(fs.readFileSync(await file.path()));
    const lesson = next.sections[0].lessons[1];
    assert.equal(lesson.id, book.sections[0].lessons[0].id);
    assert.equal(lesson.layout, "stack");
    assert.equal(
      lesson.blocks[0].steps[1].text,
      "Watch the rook leave a6 free.",
    );
    assert.equal(lesson.blocks[1].text, "The rook leaves a6 open.");
    await p.setViewportSize({ width: 390, height: 850 });
    assert(await editor.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await editor.getByRole("button", { name: "Install revision" }).click();
    await p
      .locator(".book-lesson")
      .getByRole("heading", { name: "Underpromotion lesson" })
      .waitFor();
    await p.getByRole("button", { name: "Mark complete", exact: true }).click();
    await p.getByRole("button", { name: "Edit book" }).click();
    assert.match(await editor.getByRole("status").innerText(), /revision 2/);
    p.once("dialog", (prompt) => prompt.accept());
    await editor.getByRole("button", { name: "Install revision" }).click();
    await p
      .locator(".book-lesson")
      .getByRole("heading", { name: "Underpromotion lesson" })
      .waitFor();
    await p.waitForFunction(
      () =>
        catalog.find((book) => book.id === "promotion-workshop")?.revision ===
        2,
    );
    await p.getByRole("button", { name: "Completed", exact: false }).waitFor();
    await p.getByRole("link", { name: "Library" }).click();
    await p.click("#toolmenu");
    await p.click("#openBookEditor");
    await editor.getByRole("button", { name: "New book" }).click();
    await editor.getByRole("button", { name: "Positions & exercises" }).click();
    await editor.getByRole("button", { name: "Add position" }).click();
    await editor
      .getByLabel("Position FEN")
      .fill("8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
    await editor.getByRole("button", { name: "Apply changes" }).click();
    await editor.getByRole("button", { name: "Lessons", exact: true }).click();
    await editor.getByLabel("New block type").selectOption("chessboard");
    await editor
      .getByRole("button", { name: "Add block", exact: true })
      .click();
    await preview.getByAltText("White pawn c7").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Visual book editing, validation, preview, verification, export and revisions passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
