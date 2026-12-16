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

test("Archive retains the example and rejects unreferenced or oversized content", () => {
  const {
    encodeBookArchive,
    decodeBookArchive,
  } = require("../scripts/check.cjs");
  const { strToU8, zipSync, unzipSync } = require("../vendor/fflate.js");
  const book = example();
  const bytes = encodeBookArchive(book);
  assert.equal(JSON.stringify(decodeBookArchive(bytes)), JSON.stringify(book));
  const files = unzipSync(bytes);
  assert.throws(
    () =>
      decodeBookArchive(
        zipSync({ ...files, "layouts/extra.json": strToU8("{}") }),
      ),
    /unreferenced/,
  );
  assert.throws(
    () => decodeBookArchive(zipSync({ ...files, "metadata.js": strToU8("") })),
    /Unsupported file/,
  );
  assert.throws(
    () =>
      decodeBookArchive(
        zipSync({ ...files, "positions.json": new Uint8Array(4_000_001) }),
      ),
    /expanded/,
  );
});
test("Board exercises reject malformed answers and empty piece squares", () => {
  const book = example();
  const task = book.sections[0].lessons[1].blocks.find(
    (block) => block.component === "board-task",
  );
  task.answers = [["b9"]];
  assert.throws(() => validate(book), /Invalid answer square/);
  task.mode = "piece";
  task.answers = [["b6"]];
  assert.throws(() => validate(book), /contain a piece/);
  task.mode = "arrow";
  task.answers = [["a7", "a7"]];
  assert.throws(() => validate(book), /different squares/);
});

test("Walkthroughs reject invalid ply values, squares and arrows", () => {
  const book = example();
  const board = book.sections[0].lessons[0].blocks[0];
  const original = structuredClone(board.steps);
  for (const [steps, message] of [
    [[{ ply: 9, text: "Out of range" }], /unique ply/],
    [
      [
        { ply: 0, text: "One" },
        { ply: 0, text: "Two" },
      ],
      /unique ply/,
    ],
    [[{ ply: 0, squares: ["z9"] }], /chess squares/],
    [[{ ply: 1, arrows: [{ from: "a1", to: "a1" }] }], /different starting/],
    [[{ ply: 1 }], /explanation, highlight or arrow/],
  ]) {
    board.steps = steps;
    assert.throws(() => validate(book), message);
  }
  board.steps = original;
  assert.equal(validate(book).sections[0].lessons[0].blocks[0].steps.length, 3);
});
