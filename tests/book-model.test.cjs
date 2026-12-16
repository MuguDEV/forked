const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { buildBook } = require("../scripts/build-book.cjs");
const { validate } = require("../scripts/check.cjs");
const example = () =>
  buildBook(path.join(__dirname, "../sdk/examples/endgame"));
test("Layout book builds and validates without a repertoire", () => {
  const book = example();
  assert.equal(book.chapters.length, 0);
  assert.equal(book.sections[0].lessons.length, 2);
  assert.equal(validate(book).category, "endgame");
});
test("Layout validator rejects unsupported fields and components, broken links and illegal moves", () => {
  for (const [mutate, message] of [
    [
      (b) => (b.sections[0].lessons[0].blocks[0].onclick = "alert(1)"),
      /unsupported field/,
    ],
    [
      (b) => (b.sections[0].lessons[0].blocks[0].component = "constructor"),
      /Unsupported component/,
    ],
    [
      (b) => (b.sections[0].lessons[0].blocks[0].position = "missing"),
      /unknown position/,
    ],
    [
      (b) => (b.sections[0].lessons[0].blocks[0].moves = ["Qh8"]),
      /Invalid move/,
    ],
    [(b) => (b.sections[0].lessons[1].id = "why-rook"), /Duplicate/],
  ]) {
    const book = example();
    mutate(book);
    assert.throws(() => validate(book), message);
  }
});
