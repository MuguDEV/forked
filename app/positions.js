// chess.js emits the en passant square only when a legal capture exists.
function positionKey(fen) {
  const parts = fen.trim().split(/\s+/);
  ensure(
    parts.length === 4 || parts.length === 6,
    "Paste a four- or six-field FEN.",
  );
  return new Chess(parts.join(" ")).fen().split(" ").slice(0, 4).join(" ");
}
function* indexPositions(books, positions, byId) {
  const start = new Chess().fen(),
    transitions = new Map();
  function nextFen(fen, san) {
    const key = fen + " " + san;
    if (transitions.has(key)) return transitions.get(key);
    const board = new Chess(fen);
    board.move(san, { strict: true });
    const after = board.fen();
    // Limit the temporary cache while retaining common opening prefixes.
    if (transitions.size < 32_768) transitions.set(key, after);
    return after;
  }
  for (const book of books) {
    function add(item, params, title, type, fen, n) {
      const key = fen.split(" ").slice(0, 4).join(" ");
      const id = [book.id, item.id, n].join(":");
      const ref = {
        book,
        params,
        title,
        type,
        fen,
        key,
        id,
        n,
        next: item.moves[n],
        item,
      };
      if (!positions.has(key)) positions.set(key, []);
      positions.get(key).push(ref);
      byId.set(id, ref);
    }
    function replay(item, params, title, type, initial = start) {
      let fen = initial;
      for (let n = 0; n <= item.moves.length; n++) {
        add(item, { ...params, n }, title, type, fen, n);
        if (n < item.moves.length) fen = nextFen(fen, item.moves[n]);
      }
    }
    for (const [c, chapter] of book.chapters.entries())
      for (const [l, line] of chapter.lines.entries()) {
        replay(
          line,
          { c, l },
          chapter.name + " · Line " + (l + 1),
          "Repertoire",
        );
        yield;
      }
    for (const [gameIndex, game] of book.games.entries()) {
      replay(game, { game: gameIndex }, game.who, "Game");
      yield;
    }
    if (book.sections) {
      const starts = new Map(book.positions.map(({ id, fen }) => [id, fen]));
      for (const section of book.sections)
        for (const lesson of section.lessons) {
          for (const [index, block] of lesson.blocks.entries()) {
            if (block.component !== "chessboard") continue;
            replay(
              { id: lesson.id + ":board-" + index, moves: block.moves },
              { lesson: lesson.id, start: starts.get(block.position) },
              lesson.title,
              "Lesson",
              starts.get(block.position),
            );
          }
          yield;
        }
    }
    for (const e of book.exercises || []) {
      add(e, null, e.title, "Exercise", new Chess(e.fen).fen(), 0);
      yield;
    }
  }
}
function buildPositions(books) {
  const positions = new Map(),
    byId = new Map();
  for (const step of indexPositions(books, positions, byId)) {
    /* consume all entries */
  }
  return { positions, byId };
}
async function buildPositionsInBatches(books) {
  const positions = new Map(),
    byId = new Map();
  let deadline = performance.now() + 12;
  for (const step of indexPositions(books, positions, byId)) {
    if (performance.now() < deadline) continue;
    await new Promise((resolve) => setTimeout(resolve, 0));
    deadline = performance.now() + 12;
  }
  return { positions, byId };
}
