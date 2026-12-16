const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { buildBook } = require("../scripts/build-book.cjs");
const fs = require("node:fs");
const { decodeBookArchive } = require("../scripts/check.cjs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = process.env.FORKED_URL || "http://127.0.0.1:3000/";
    await p.goto(url);
    await p.evaluate(() => {
      localStorage.setItem(
        packKey("ruy-lopez") + ".done",
        JSON.stringify({ "0-0": true }),
      );
      localStorage.setItem(
        packKey("ruy-lopez") + ".last",
        JSON.stringify({ c: 0, l: 0, n: 6 }),
      );
    });
    await p.click("#readLessons");
    await p.locator(".book-lesson h2").waitFor();
    assert.match(await p.locator(".book-lesson h2").innerText(), /^Line 1/);
    assert(await p.getByRole("button", { name: "✓ Completed" }).isDisabled());
    await p.getByRole("button", { name: "Next move", exact: true }).click();
    assert((await p.locator(".book-move-note").innerText()).length > 0);
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.getByRole("button", { name: "Export .forked" }).click(),
    ]);
    assert.equal(
      decodeBookArchive(fs.readFileSync(await file.path())).sections.length,
      20,
    );
    await p.getByRole("link", { name: "Repertoire board" }).click();
    await p.waitForSelector("#board img");
    assert.equal(await p.evaluate(() => n), 6);
    await p.goto(url + "#/library");
    await p.waitForSelector("#findBook:visible");
    const sample = buildBook("sdk/examples/endgame");
    // Seed enough valid books to force migration of the old collection.
    await p.evaluate((model) => {
      const old = Array.from({ length: 120 }, (_, i) => ({
        ...model,
        id: "test-book-" + i,
        title: "Test book " + i,
        introduction: "Sample introduction. ".repeat(250),
      }));
      localStorage.setItem(libraryKey, JSON.stringify(old));
    }, sample);
    await p.reload();
    await p.getByText("121 books", { exact: true }).waitFor();
    assert.equal(await p.locator("#bookList section").count(), 24);
    await p.click("#moreBooks");
    assert.equal(await p.locator("#bookList section").count(), 48);
    await p.fill("#findBook", "Test book 119");
    await p
      .getByRole("button", { name: "Open Test book 119", exact: true })
      .waitFor();
    await p.click("#importLibrary");
    await p.setInputFiles("#upload", {
      name: "archive-test.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(sample)),
    });
    await p.click("#importForm .cta");
    await p.locator(".book-lesson h2").waitFor();
    assert.equal(
      await p.evaluate(() => localStorage.getItem(libraryKey)),
      "indexeddb-v1",
    );
    await p.reload();
    await p.locator(".book-lesson h2").waitFor();
    await p.getByRole("link", { name: "Library" }).click();
    await p.getByText("122 books", { exact: true }).waitFor();
    await p.click("#importLibrary");
    sample.revision = 2;
    await p.setInputFiles("#upload", {
      name: "revision.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(sample)),
    });
    p.once("dialog", (dialog) => dialog.accept());
    await p.click("#importForm .cta");
    await p.locator(".book-lesson h2").waitFor();
    await p.reload();
    await p.locator(".book-lesson h2").waitFor();
    assert.equal(await p.evaluate(() => active.revision), 2);
    assert.equal(
      await p.evaluate(async () => {
        const db = await openLibraryDatabase();
        return new Promise((resolve, reject) => {
          const request = db
            .transaction("backups")
            .objectStore("backups")
            .get("forked.book.promotion-workshop.backup");
          request.onsuccess = () => resolve(request.result?.book.revision);
          request.onerror = () => reject(request.error);
        });
      }),
      1,
    );
    await p.goto(url + "#/repertoire");
    await p.waitForSelector("#repBoard img");
    assert.equal(await p.locator(".repSource").count(), 0);
    await p.fill("#positionQuery", "8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
    await p.click("#findPosition button");
    assert.match(await p.innerText("#positionStatus"), /122 books/);
    const group = p
      .locator(".repGroup")
      .filter({ has: p.getByRole("button", { name: "c8=R →", exact: true }) });
    await group.locator("button[aria-expanded]").click();
    assert.equal(await group.locator(".repSource").count(), 24);
    await group.getByRole("button", { name: "Show more sources" }).click();
    assert.equal(await group.locator(".repSource").count(), 48);
    assert.deepEqual(errors, []);
    console.log(
      "Ruy Lopez migration, progress, paging, IndexedDB and bounded position results passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
