const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {
  createLayoutDraft,
  layoutVerification,
  layoutDraftSource,
  applyLessonNote,
} = require("../scripts/check.cjs");
const raw = fs.readFileSync(
  require("node:path").join(__dirname, "../sdk/examples/marker-draft.md"),
  "utf8",
);
const fixture = () =>
  createLayoutDraft(raw, {
    id: "audit-test",
    title: "Audit test",
    author: "Study notes",
    category: "mixed",
  });
test("Layout verification compares every replay with a distinct reference row", () => {
  const { book, reference } = fixture();
  const report = layoutVerification(book, reference);
  assert.equal(report.source.matched, 2);
  assert.equal(report.sourceEvidence[1].sourcePage, 2);
  const lesson = book.sections[0].lessons[0];
  lesson.blocks.push({ ...lesson.blocks[0] });
  const doubled = layoutVerification(book, reference);
  assert.equal(doubled.source.matched, 2);
  assert.equal(doubled.source.missing, 1);
  const changed = layoutDraftSource(raw.replace("2.Nf3 Nc6", "2.Nc3 Nc6"));
  const mismatch = layoutVerification(book, changed);
  assert.equal(mismatch.source.unused, 1);
  assert.equal(layoutVerification(book).source, null);
});
test("Finding evidence leaves AI notes for review even after an engine comparison", () => {
  const { book, reference } = fixture();
  applyLessonNote(
    book.sections[0].lessons[0],
    JSON.stringify({
      lessonId: "lesson-1",
      heading: "AI idea",
      text: "Check a6.",
    }),
  );
  const { Chess } = require("../scripts/check.cjs");
  const exercise = book.exercises.at(-1);
  const board = new Chess(exercise.fen);
  board.move(exercise.moves[0]);
  const scores = {
    [exercise.fen]: [12, 200, ["f1b5"]],
    [board.fen()]: [12, 0, []],
  };
  const report = layoutVerification(book, reference, scores);
  assert.equal(report.engine.checked, 1);
  assert(
    report.findings.some(
      (f) => f.kind === "Engine" && f.message.includes("Bb5"),
    ),
  );
  assert(
    report.findings.some(
      (f) =>
        f.kind === "AI teaching note" &&
        f.reviewText === "Check a6." &&
        !f.reviewed,
    ),
  );
});
