const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  positionKey,
  buildPositions,
  catalog,
} = require("../scripts/check.cjs");
test("Position equality includes side, castling and only legal en passant", () => {
  const key = positionKey;
  assert.equal(
    key("4k3/8/8/3p4/8/8/8/4K3 w - d6 0 1"),
    key("4k3/8/8/3p4/8/8/8/4K3 w - - 12 37"),
  );
  for (const fen of [
    "4k3/8/8/3pP3/8/8/8/4K3 w - d6",
    "4k3/8/8/8/8/8/8/4K2R w K -",
    "4k3/8/8/8/8/8/8/4K3 b - -",
  ]) {
    assert.notEqual(key(fen), key(fen.split(" ")[0] + " w - -"));
  }
  assert.equal(
    key("k3r3/8/8/3pP3/8/8/8/4K3 w - d6"),
    key("k3r3/8/8/3pP3/8/8/8/4K3 w - -"),
  );
});
test("Transpositions share a position and retain each source and continuation", () => {
  const books = [
    ["Nf3", "d5", "g3", "Nf6", "Bg2"],
    ["g3", "Nf6", "Nf3", "d5", "d4"],
  ].map((moves, i) => ({
    id: "book" + i,
    chapters: [{ name: "test", lines: [{ id: "line", moves }] }],
    games: [],
  }));
  const { positions, byId } = buildPositions(books);
  const refs = positions.get(byId.get("book0:line:4").key);
  assert.deepEqual(
    Array.from(refs, (r) => r.next),
    ["Bg2", "d4"],
  );
  assert.equal(refs[1].book.id, "book1");
  assert.equal(refs[1].params.n, 4);
});
