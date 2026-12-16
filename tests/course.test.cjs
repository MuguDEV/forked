const test = require("node:test"),
  assert = require("node:assert/strict");
const api = require("../scripts/check.cjs");
test("Only the Ruy Lopez is bundled and all 95 lines match the index", () => {
  assert.equal(api.catalog.length, 1);
  const b = api.validate(api.catalog[0]),
    a = api.audit(b, api.originalIndex);
  assert.equal(a.chapters, 18);
  assert.equal(a.lines, 95);
  assert.equal(a.sourceCheck.found, 95);
  assert.equal(a.games, 3);
  assert.equal(a.sourceCheck.missing.length, 0);
  assert.equal(a.pending.length, 0);
  assert.equal(a.plies, 1820);
  assert.equal(a.flags.length, 10);
});
test("Marker-style pages and OCR punctuation preserve references and warn about diagrams", () => {
  const src = api.markdownSource(
    "{6}" +
      "-".repeat(48) +
      "\n## Index of variations\n### Berlin\n**1.e4 e5 2.Nf3 Nc6 3.Bb5**\n3…Nf6 4.0-0 84\n![position](p.png)",
  );
  assert.equal(src.rows[0].sourcePage, 7);
  assert.equal(src.rows[0].page, "84");
  assert.equal(src.rows[0].moves.at(-1), "O-O");
  assert.equal(src.issues.length, 1);
});
test("Illegal moves and unverifiable claims are not silently approved", () => {
  const src = api.markdownSource("# Study\n1.e4 e5 2.Nf3\n1.e6 e5");
  assert.equal(src.issues.length, 1);
  const b = api.draft(src, "Example", "Test", "white");
  const line = b.chapters[0].lines[0];
  line.notes[2] = "The knight attacks the queen on a3.";
  assert.ok(api.audit(b, src).claims.length);
  line.moves[2] = "Nh6";
  assert.throws(() => api.validate(b), /illegal/);
});
