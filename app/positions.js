// chess.js emits the en passant square only when a legal capture exists.
function positionKey(fen) {
  const parts = fen.trim().split(/\s+/);
  ensure(
    parts.length === 4 || parts.length === 6,
    "Paste a four- or six-field FEN.",
  );
  const board = new Chess(parts.join(" "));
  const [layout, turn, rights, ep] = board.fen().split(" ");
  return [layout, turn, rights, ep].join(" ");
}
function buildPositions(books) {
  const positions = new Map(),
    byId = new Map();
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
    function replay(item, params, title, type) {
      const g = new Chess();
      for (let n = 0; n <= item.moves.length; n++) {
        add(item, { ...params, n }, title, type, g.fen(), n);
        if (n < item.moves.length) g.move(item.moves[n], { strict: true });
      }
    }
    book.chapters.forEach((ch, c) =>
      ch.lines.forEach((line, l) =>
        replay(line, { c, l }, ch.name + " · Line " + (l + 1), "Repertoire"),
      ),
    );
    book.games.forEach((game, i) =>
      replay(game, { game: i }, game.who, "Game"),
    );
    for (const e of book.exercises || [])
      add(e, null, e.title, "Exercise", new Chess(e.fen).fen(), 0);
  }
  return { positions, byId };
}
