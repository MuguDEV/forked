const names = {
  p: "pawn",
  b: "bishop",
  r: "rook",
  q: "queen",
  n: "knight",
  k: "king",
};
function describe(board, m) {
  const who = m.color === "w" ? "White" : "Black",
    piece = names[m.piece];
  let note =
    who +
    " " +
    (m.san.startsWith("O-O")
      ? "castles " + (m.san.startsWith("O-O-O") ? "queenside" : "kingside")
      : m.captured
        ? "captures the " +
          names[m.captured] +
          " on " +
          m.to +
          " with the " +
          piece
        : "moves the " + piece + " from " + m.from + " to " + m.to) +
    ".";
  if (board.isCheckmate()) return note + " Checkmate.";
  if (board.inCheck())
    note += " The king is in check. Look for a capture, block or king move.";
  const targets = board
    .board()
    .flat()
    .filter(
      (x) =>
        x &&
        x.color !== m.color &&
        x.type !== "k" &&
        board.attackers(x.square, m.color).includes(m.to),
    );
  const center = ["e4", "d4", "e5", "d5"].filter((x) =>
    board.attackers(x, m.color).includes(m.to),
  );
  const guards = board.attackers(m.to, m.color);
  if (targets.length)
    note +=
      " From " +
      m.to +
      " it attacks " +
      targets
        .map((x) => "the " + names[x.type] + " on " + x.square)
        .join(" and ") +
      ". Check whether the target is defended.";
  else if (center.length)
    note +=
      " From " +
      m.to +
      " it controls " +
      center.join(" and ") +
      ". Compare how both sides can contest the center.";
  else if (guards.length)
    note +=
      " The piece on " +
      guards[0] +
      " covers " +
      m.to +
      ". Check whether that defender can move freely.";
  else
    note +=
      " There is no direct defender on " +
      m.to +
      ". Check whether the opponent can exploit that.";
  return note;
}
function draft(source, title, author, side) {
  let chapters = [],
    byName = new Map();
  for (let r of source.rows) {
    let g = new Chess(),
      notes = r.moves.map((m, i) => {
        let move = g.move(m);
        return r.notes?.[i] || describe(g, move);
      });
    let ch = byName.get(r.name);
    if (!ch) {
      let k = Math.max(0, r.moves.length - 1);
      if (k % 2 !== Number(side === "black")) k--;
      ensure(k >= 0, "This source has no move for the chosen side.");
      let context = r.moves.slice(Math.max(0, k - 4), k).join(" ");
      ch = {
        name: r.name,
        plan:
          "Replay the line to find " +
          r.moves[k] +
          " on move " +
          (Math.floor(k / 2) + 1) +
          ". " +
          notes[k],
        lines: [],
        lesson: {
          title: "Find the move for " + side,
          idea: notes[Math.max(0, k - 1)],
          example: r.moves
            .slice(0, k + 3)
            .map((m, i) => (i % 2 ? "" : i / 2 + 1 + ".") + m)
            .join(" "),
          question: context
            ? "After " + context + ", what comes next in this line?"
            : "How does the line begin?",
          answer: r.moves[k] + " · " + notes[k],
        },
      };
      byName.set(r.name, ch);
      chapters.push(ch);
    }
    ch.lines.push({
      moves: r.moves,
      notes,
      page: r.page,
      sourcePage: r.sourcePage,
    });
  }
  ensure(
    chapters.length,
    "No complete legal lines found. Use an English SAN index, numbered text or PGN.",
  );
  return validate({
    format: "forked-1",
    id: "course-" + Date.now(),
    title,
    author,
    side,
    start: 0,
    chapters,
    games: [],
  });
}
