const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { decodeBookArchive } = require("../scripts/check.cjs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 850 } });
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    p.setDefaultTimeout(15000);
    await p.goto(process.env.FORKED_URL || "http://127.0.0.1:3000/");
    await p.click("#toolmenu");
    await p.click("#createLayout");
    await p.setInputFiles("#layoutDraftFile", "sdk/examples/marker-draft.md");
    await p.fill("#layoutDraftId", "studio-test");
    await p.fill("#layoutDraftTitle", "Studio test");
    await p.fill("#layoutDraftAuthor", "Original sample");
    await p.click("#layoutDraftBuild");
    await p
      .getByText("2 lessons · 0 source warnings", { exact: true })
      .waitFor();
    await p
      .locator("#layoutDraftBoard button")
      .filter({ hasText: "Next" })
      .click();
    await p.getByAltText("White rook c8").waitFor();
    await p
      .getByText("Write a note with your AI assistant", { exact: true })
      .click();
    assert.match(await p.inputValue("#layoutDraftPrompt"), /c8=R/);
    await p.fill(
      "#layoutDraftNote",
      JSON.stringify({
        lessonId: "lesson-1",
        heading: "Avoid stalemate",
        text: "A rook leaves a6 available.",
      }),
    );
    await p.click("#layoutDraftApply");
    await p
      .locator("#layoutDraftExplanation")
      .filter({ hasText: "A rook leaves a6" })
      .waitFor();
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#layoutDraftExport"),
    ]);
    const book = decodeBookArchive(fs.readFileSync(await file.path()));
    assert.equal(book.sections[0].lessons[0].blocks[2].role, "ai-explanation");
    await p.click("#layoutDraftInstall");
    await p
      .getByRole("heading", { name: "Studio test", exact: true })
      .waitFor();
    await p.getByText("A rook leaves a6 available.", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Markdown draft, replay preview, AI note, archive export and local install passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
