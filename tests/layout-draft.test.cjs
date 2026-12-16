const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  createLayoutDraft,
  applyLessonNote,
  encodeBookArchive,
  decodeBookArchive,
} = require("../scripts/check.cjs");
const metadata = {
  id: "marker-test",
  title: "Marker test",
  author: "Study notes",
  category: "mixed",
};
const raw = fs.readFileSync(
  path.join(__dirname, "../sdk/examples/marker-draft.md"),
  "utf8",
);
test("Markdown drafts preserve lesson order, Marker pages and legal FEN continuations", () => {
  const { book, references, issues } = createLayoutDraft(raw, metadata);
  assert.deepEqual(
    Array.from(book.sections, (s) => s.title),
    ["Promotion technique", "Opening development"],
  );
  assert.equal(issues.length, 0);
  assert.equal(references.get("lesson-2").sourcePage, 2);
  assert.equal(book.exercises[0].moves[0], "Ka6");
  assert.equal(decodeBookArchive(encodeBookArchive(book)).sections.length, 2);
});
test("Invalid continuations are reported and fenced instructions are ignored", () => {
  const { book, issues } = createLayoutDraft(
    raw + "\n~~~text\n1.d4 d5\n~~~\nFEN: invalid\nLine: Qh5\n",
    metadata,
  );
  assert.equal(book.sections.length, 2);
  assert.equal(issues.length, 1);
  assert.match(issues[0].reason, /FEN/);
});
test("AI notes can update prose only for the selected lesson", () => {
  const { book } = createLayoutDraft(raw, metadata);
  const lesson = book.sections[0].lessons[0];
  assert.throws(
    () =>
      applyLessonNote(
        lesson,
        '{"lessonId":"lesson-2","text":"Test","heading":"Test"}',
      ),
    /another lesson/,
  );
  assert.throws(
    () =>
      applyLessonNote(
        lesson,
        '{"lessonId":"lesson-1","text":"Test","heading":"Test","moves":["c8=Q"]}',
      ),
    /unsupported field/,
  );
  applyLessonNote(
    lesson,
    '{"lessonId":"lesson-1","text":"A rook leaves a6 available.","heading":"Avoid stalemate"}',
  );
  assert.equal(lesson.blocks[2].role, "ai-explanation");
  assert.equal(lesson.blocks[0].moves[0], "c8=R");
});
