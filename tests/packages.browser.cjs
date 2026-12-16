const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await browser.newPage(),
      url = process.env.FORKED_URL || "http://127.0.0.1:3000/";
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url);
    async function upload(book) {
      await p.click("#toolmenu");
      await p.click("#add");
      await p.setInputFiles("#upload", {
        name: "local.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(book)),
      });
      await p.click("#importForm .cta");
    }
    const b = await p.evaluate(() => {
      const b = structuredClone(catalog[0]);
      b.id = "local-study";
      b.title = "Local study";
      b.games = [];
      b.chapters = b.chapters.slice(0, 2);
      b.cover.tone = 2;
      return b;
    });
    await upload(b);
    await p.waitForSelector("#importer", { state: "hidden" });
    await p.evaluate(() => {
      const prefix = packKey("local-study");
      for (const [k, v] of Object.entries({
        last: { c: 0, l: 0, n: 6 },
        done: { "0-0": true },
        marks: [{ c: 0, l: 0, n: 6, game: null, label: "Test" }],
        review: { cards: { "0-0": { at: 6, due: 100 } }, log: [{ k: "0-0" }] },
      }))
        localStorage.setItem(prefix + "." + k, JSON.stringify(v));
    });
    b.chapters.reverse();
    b.revision = 2;
    const bad = structuredClone(b);
    bad.chapters[1].lines[0].id = "new-id";
    await upload(bad);
    await p.waitForFunction(() =>
      document.querySelector("#error").textContent.includes("Cannot remove"),
    );
    await p.keyboard.press("Escape");
    p.on("dialog", (d) => d.accept());
    // Fail the last write after staging backup and new progress.
    assert(
      await p.evaluate((candidate) => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (key === libraryKey) throw new Error("Simulated quota");
          return write.call(this, key, value);
        };
        try {
          installBook(validate(candidate));
          return false;
        } catch (error) {
          return (
            error.message === "Simulated quota" &&
            read(libraryKey)[0].revision === 1 &&
            read("forked.book.local-study.last").c === 0 &&
            !Object.keys(localStorage).some(
              (k) => k.endsWith(".backup") || k.includes(".r2."),
            )
          );
        } finally {
          Storage.prototype.setItem = write;
        }
      }, b),
    );
    await upload(b);
    await p.waitForSelector("#importer", { state: "hidden" });
    await p.reload();
    assert(
      await p.evaluate(() => {
        const prefix = packKey("local-study");
        return (
          prefix.endsWith(".r2") &&
          catalog.length === 2 &&
          read(prefix + ".last").c === 1 &&
          read(prefix + ".done")["1-0"] &&
          read(prefix + ".marks")[0].c === 1 &&
          read(prefix + ".review").cards["1-0"].at === 6 &&
          read("forked.book.local-study.backup").mapping["0-0"] === "1-0"
        );
      }),
    );
    await p.click("#toolmenu");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#export"),
    ]);
    const data = JSON.parse(fs.readFileSync(await file.path()));
    assert.equal(data.verification.revision, 2);
    assert.equal(data.cover.tone, 2);
    assert(!data.marks && !data.review);
    await p.keyboard.press("Escape");
    await p.click(".enter");
    await p.waitForSelector("#board img");
    assert(await p.evaluate(() => c === 1 && l === 0 && n === 6));
    assert.deepEqual(errors, []);
    console.log("Book update, backup, export and resume passed");
  } finally {
    await browser.close();
  }
})();
