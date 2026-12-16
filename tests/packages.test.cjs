const test = require("node:test"),
  assert = require("node:assert/strict");
const api = require("../scripts/check.cjs");
const fixture = () => structuredClone(api.catalog[0]);
test("legacy course upgrade, version rejection and ID validation", () => {
  const old = fixture();
  old.format = "forked-1";
  delete old.revision;
  assert.equal(api.validate(old).revision, 1);
  old.format = "forked-3";
  assert.throws(() => api.validate(old), /format/);
  const b = fixture();
  b.chapters[1].lines[0].id = b.chapters[0].lines[0].id;
  assert.throws(() => api.validate(b), /duplicate/);
});
test("stable lines and games survive reordering, incompatible edits stop migration", () => {
  const old = fixture(),
    b = fixture();
  b.chapters.reverse();
  b.chapters.at(-1).lines.reverse();
  b.games.reverse();
  api.validate(b);
  const state = {
    last: { c: 0, l: 0, n: 6 },
    marks: [{ c: 0, l: 0, n: 7, game: 0 }],
    done: { "0-0": true },
    review: { cards: { "0-0": { due: 123, at: 6 } }, log: [{ k: "0-0" }] },
  };
  const { state: s } = api.migrateProgress(old, b, state);
  assert.equal(s.last.c, 17);
  assert.equal(s.last.l, 5);
  assert.equal(s.last.n, 6);
  assert.equal(s.marks[0].game, 2);
  assert.equal(s.marks[0].c, b.games[2].c);
  assert.equal(s.done["17-5"], true);
  assert.equal(s.review.cards["17-5"].due, 123);
  assert.equal(s.review.log[0].k, "17-5");
  b.chapters.at(-1).lines.at(-1).moves.pop();
  assert.throws(() => api.migrateProgress(old, b, state), /change moves/);
});
test("package includes a replayable index and refreshed evidence without raw source", () => {
  const b = fixture(),
    src = structuredClone(api.originalIndex);
  src.rows[0].raw = "private test text";
  b.review = { log: ["private test text"] };
  b.verification = { claims: ["obsolete"] };
  const pack = api.packageBook(b, src);
  assert.equal(pack.verification.sourceCheck.found, 95);
  assert.equal(pack.verification.reviewed.length, 10);
  assert.equal(pack.verification.claims.length, 0);
  assert(!JSON.stringify(pack).includes("private test text"));
  assert.equal(api.validate(pack).format, "forked-2");
});
test("Exercise diagrams, solutions and strategy choices are validated", () => {
  const b = fixture();
  const pack = api.packageBook(b, api.originalIndex);
  assert.equal(pack.verification.exercises, 6);
  assert.equal(api.validate(pack).exercises.length, 6);
  const ending = b.exercises.find((e) => e.id === "rook-promotion");
  const g = new api.Chess(ending.fen);
  g.move("c8=Q");
  assert(g.isStalemate());
  g.undo();
  g.move(ending.moves[0]);
  assert.equal(g.moves().join(), "Ka6");
  b.exercises[0].correct = 10;
  assert.throws(() => api.validate(b), /strategy/);
  b.exercises[0].correct = 1;
  ending.moves = ["h4"];
  assert.throws(() => api.validate(b), /move/);
});
