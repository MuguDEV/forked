const catalog = [],
  { Chess } = ChessLib;
const get = (id) => document.getElementById(id);
const read = (key, otherwise) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? otherwise;
  } catch {
    return otherwise;
  }
};
const libraryKey = "forked.library.v1";
const revisionKey = (b) =>
  "forked.book." + b.id + (b.revision > 1 ? ".r" + b.revision : "");
const packKey = (id) => revisionKey(catalog.find((b) => b.id === id) || { id });
function ensure(test, message) {
  if (!test) throw Error(message);
}
function prose(s) {
  ensure(
    typeof s === "string" && s.trim().length && !/[<>]/.test(s),
    "Use plain nonempty text without angle brackets.",
  );
  return s;
}
function checkMoves(line, context) {
  ensure(
    Array.isArray(line.moves) && line.moves.length && line.moves.length <= 400,
    context + " needs 1–400 moves.",
  );
  const board = new Chess();
  line.moves = line.moves.map((m, i) => {
    try {
      return board.move(String(m), { strict: true }).san;
    } catch {
      throw Error(
        context +
          " has an illegal move at ply " +
          (i + 1) +
          ". Check " +
          String(m),
      );
    }
  });
}
function validate(book) {
  if (isLayoutBook(book)) return validateLayoutBook(book);
  if (book.format === "tempo-1") book.format = "forked-1";
  ensure(
    ["forked-1", "forked-2"].includes(book.format) &&
      typeof book.id === "string" &&
      /^[a-z0-9-]{1,64}$/.test(book.id),
    "Use format forked-1 or forked-2 and a lowercase book id.",
  );
  prose(book.title);
  prose(book.author);
  ensure(["white", "black"].includes(book.side), "Select white or black.");
  book.start ??= 0;
  ensure(
    Number.isInteger(book.start) && book.start >= 0,
    "Start must be a nonnegative integer.",
  );
  ensure(
    Array.isArray(book.chapters) && book.chapters.length,
    "Add at least one chapter.",
  );
  for (let ch of book.chapters) {
    prose(ch.name);
    prose(ch.plan);
    for (let f of ["title", "idea", "example", "question", "answer"])
      prose(ch.lesson?.[f]);
    ensure(
      Array.isArray(ch.lines) && ch.lines.length,
      "Each chapter needs a line.",
    );
    ch.lines.forEach((line, i) => {
      checkMoves(line, ch.name + " line " + (i + 1));
      ensure(
        line.moves.length >
          book.start + Number(book.start % 2 !== Number(book.side === "black")),
        "No practice move left in " + ch.name + ". Lower start.",
      );
      if (line.page != null)
        ensure(/^\d+$/.test(String(line.page)), "Use a numeric page.");
      line.notes ??= [];
      ensure(
        Array.isArray(line.notes) && line.notes.length <= line.moves.length,
        "Use a list of notes in move order.",
      );
      line.notes.forEach((t) => {
        if (t !== null && t !== "") prose(t);
      });
    });
  }
  book.games ??= [];
  ensure(Array.isArray(book.games), "Games must be an array.");
  if (book.format === "forked-2") indexBook(book);
  for (let g of book.games) {
    prose(g.who);
    prose(g.event);
    checkMoves(g, g.who);
    ensure(
      [g.c, g.l, g.start].every(Number.isInteger) &&
        book.chapters[g.c]?.lines[g.l] &&
        g.start >= 1 &&
        g.start <= g.moves.length &&
        g.notes?.[g.start],
      "Check game indices and add a note at the start.",
    );
    for (let [i, t] of Object.entries(g.notes)) {
      ensure(
        /^\d+$/.test(i) && Number(i) <= g.moves.length,
        "Invalid game ply.",
      );
      prose(t);
    }
  }
  if (book.format !== "forked-2") {
    upgradeBook(book);
    indexBook(book);
  }
  return book;
}
function fromPGN(raw, title, side) {
  ensure(
    !raw.replace(/\{[^}]*\}/g, "").includes("("),
    "This importer reads one main line. Export variations as separate lines in a JSON book.",
  );
  ensure(
    !/\[FEN |\[SetUp |\[Event [^\n]*[\s\S]*\[Event /i.test(raw),
    "Use one game from the standard starting position.",
  );
  let b = new Chess();
  b.loadPgn(raw);
  const notes = Object.fromEntries(
    b.getComments().map((x) => [x.fen, x.comment]),
  );
  const moves = b.history(),
    comments = b.history({ verbose: true }).map((m) => notes[m.after] || "");
  return {
    format: "forked-1",
    id: "study-" + Date.now(),
    title,
    author: "My PGN",
    side,
    start: 0,
    chapters: [
      {
        name: title,
        plan: "Recall the moves from your PGN. Compare candidates with Analyze.",
        lesson: {
          title: "Replay the game",
          idea: "Pause before each move and predict the reply. Use the annotations where available.",
          example: moves.slice(0, 10).join(" "),
          question: "Where did your choice differ?",
          answer: "Try that move in Analyze and compare the first reply.",
        },
        lines: [{ moves, notes: comments }],
      },
    ],
  };
}

function pgnSource(raw, title, side) {
  const chunks = raw
    .trim()
    .split(/\r?\n\s*(?=\[Event\s+")/g)
    .filter((s) => s.trim());
  const rows = chunks.map((s, index) => {
    const row = fromPGN(s, title, side).chapters[0].lines[0];
    const event = s
      .match(/^\[Event "([^"]+)"\]/m)?.[1]
      ?.replace(/ · Line \d+$/, "");
    return {
      ...row,
      name: event && event !== "?" ? event : title,
      sourcePage: index + 1,
    };
  });
  return {
    scope: "PGN main lines",
    issues: [],
    normal: [],
    rows,
    pages: chunks.length,
  };
}
