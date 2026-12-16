const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  catalog,
  migrateRuyLayout,
  encodeBookArchive,
  decodeBookArchive,
  buildPositions,
} = require("../scripts/check.cjs");
test("Ruy Lopez layout migration retains course identity, all authored continuations and notes", () => {
  const legacy = catalog[0],
    book = migrateRuyLayout(legacy);
  assert.equal(book.id, legacy.id);
  assert.equal(book.sections.length, 20);
  assert.equal(book.sections.flatMap((s) => s.lessons).length, 122);
  for (const chapter of legacy.chapters) {
    const section = book.sections.find((s) => s.id === chapter.id);
    for (const line of chapter.lines) {
      const lesson = section.lessons.find((l) => l.id === line.id);
      assert.deepEqual(
        Array.from(lesson.blocks[0].moves),
        Array.from(line.moves),
      );
      assert.deepEqual(
        Array.from(lesson.blocks[0].notes),
        Array.from(line.notes),
      );
    }
  }
  for (const g of legacy.games) {
    const game = book.sections
      .find((s) => s.id === "master-games")
      .lessons.find((l) => l.id === g.id);
    assert.equal(game.blocks[1].moves.length, g.moves.length);
    for (const [ply, note] of Object.entries(g.notes))
      assert.equal(game.blocks[1].notes[Number(ply) - 1], note);
  }
  assert.equal(book.exercises.length, 6);
  assert.equal(decodeBookArchive(encodeBookArchive(book)).sections.length, 20);
});
test("Layout positions participate in cross-book position search", () => {
  const book = migrateRuyLayout(catalog[0]),
    result = buildPositions([book]);
  const ref = result.byId.get("ruy-lopez:line-1-1:board-0:1");
  assert.equal(ref.type, "Lesson");
  assert.equal(ref.params.lesson, "line-1-1");
  assert.equal(result.positions.get(ref.key).includes(ref), true);
});
