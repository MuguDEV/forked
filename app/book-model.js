// Shared contract for imported books, the compiler and the browser.
const isLayoutBook = (book) => book?.format === "forked-3";
const layoutTypes = Object.freeze({
  text: ["component", "heading", "text", "source", "role"],
  chessboard: ["component", "position", "moves", "notes", "steps"],
  quiz: ["component", "question", "choices", "answer", "feedback"],
  exercise: ["component", "exercise", "label"],
  "board-task": [
    "component",
    "position",
    "mode",
    "question",
    "answers",
    "hint",
    "feedback",
  ],
});

function bookFields(value, fields, context) {
  ensure(
    value && typeof value === "object" && !Array.isArray(value),
    context + " must be an object.",
  );
  for (const key of Object.keys(value))
    ensure(
      fields.includes(key),
      context + " has an unsupported field “" + key + "”.",
    );
}
function bookId(value) {
  ensure(
    typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value),
    "Use a lowercase ID with letters, digits and hyphens.",
  );
}
function bookList(value, min, max, context) {
  ensure(
    Array.isArray(value) && value.length >= min && value.length <= max,
    context + " needs " + min + "–" + max + " entries.",
  );
}
function validateLayoutBook(book) {
  bookFields(
    book,
    [
      "format",
      "id",
      "title",
      "author",
      "category",
      "revision",
      "introduction",
      "cover",
      "positions",
      "sections",
      "exercises",
      "chapters",
      "games",
    ],
    "Book",
  );
  bookId(book.id);
  for (const field of ["title", "author", "introduction"]) prose(book[field]);
  ensure(
    [
      "opening",
      "strategy",
      "endgame",
      "tactics",
      "games",
      "calculation",
      "fundamentals",
      "mixed",
    ].includes(book.category),
    "Unknown book category.",
  );
  bookFields(book.cover, ["tone"], "Cover");
  book.chapters ??= [];
  book.games ??= [];
  book.exercises ??= [];
  ensure(
    Array.isArray(book.chapters) &&
      !book.chapters.length &&
      Array.isArray(book.games) &&
      !book.games.length,
    "Use sections for lessons and chessboard blocks for game replay.",
  );
  indexBook(book);
  bookList(book.positions, 0, 2000, "Positions");
  const positions = new Map();
  for (const position of book.positions) {
    bookFields(position, ["id", "fen"], "Position");
    bookId(position.id);
    ensure(!positions.has(position.id), "Duplicate position ID.");
    const board = new Chess(prose(position.fen));
    position.fen = board.fen();
    positions.set(position.id, position.fen);
  }
  const ids = new Set();
  const register = (item) => {
    bookId(item.id);
    ensure(
      !ids.has(item.id),
      "Duplicate section or lesson ID “" + item.id + "”.",
    );
    ids.add(item.id);
    prose(item.title);
  };
  bookList(book.sections, 1, 80, "Sections");
  for (const section of book.sections) {
    bookFields(section, ["id", "title", "lessons"], "Section");
    register(section);
    bookList(section.lessons, 1, 200, "Lessons");
    for (const lesson of section.lessons) {
      bookFields(lesson, ["id", "title", "layout", "blocks"], "Lesson");
      register(lesson);
      ensure(
        ["stack", "split"].includes(lesson.layout),
        "Unknown lesson layout.",
      );
      bookList(lesson.blocks, 1, 24, "Lesson blocks");
      for (const block of lesson.blocks) {
        const type = block?.component;
        ensure(
          Object.hasOwn(layoutTypes, type),
          "Unsupported component “" + String(type) + "”.",
        );
        bookFields(block, layoutTypes[type], "Component " + type);
        if (type === "text") {
          prose(block.text);
          if (block.heading !== undefined) prose(block.heading);
          if (block.source !== undefined) prose(block.source);
          if (block.role !== undefined)
            ensure(
              [
                "author-recommendation",
                "game-move",
                "ai-explanation",
                "engine-analysis",
                "original",
              ].includes(block.role),
              "Unknown attribution role.",
            );
        }
        if (type === "chessboard") {
          ensure(
            positions.has(block.position),
            "Board refers to an unknown position.",
          );
          bookList(block.moves, 0, 400, "Board moves");
          if (block.notes !== undefined) {
            ensure(
              Array.isArray(block.notes) &&
                block.notes.length === block.moves.length,
              "Move notes must align with the replay.",
            );
            for (const note of block.notes) if (note !== "") prose(note);
          }
          const board = new Chess(positions.get(block.position));
          for (const san of block.moves)
            board.move(prose(san), { strict: true });
          if (block.steps !== undefined) validateReplaySteps(block);
        }
        if (type === "quiz") {
          prose(block.question);
          bookList(block.choices, 2, 6, "Quiz choices");
          block.choices.forEach(prose);
          ensure(
            Number.isInteger(block.answer) &&
              block.answer >= 0 &&
              block.answer < block.choices.length,
            "Invalid quiz answer.",
          );
          prose(block.feedback);
        }
        if (type === "board-task") checkBoardTask(block, positions);
        if (type === "exercise") {
          ensure(
            book.exercises.some((e) => e.id === block.exercise),
            "Unknown exercise ID.",
          );
          prose(block.label);
        }
      }
    }
  }
  return book;
}
function validateReplaySteps(block) {
  const seen = new Set();
  const square = (value) =>
    typeof value === "string" && /^[a-h][1-8]$/.test(value);
  bookList(block.steps, 0, block.moves.length + 1, "Walkthrough steps");
  for (const step of block.steps) {
    bookFields(step, ["ply", "text", "squares", "arrows"], "Walkthrough step");
    ensure(
      Number.isInteger(step.ply) &&
        step.ply >= 0 &&
        step.ply <= block.moves.length &&
        !seen.has(step.ply),
      "Each walkthrough step needs a unique ply within the replay.",
    );
    seen.add(step.ply);
    if (step.text !== undefined) prose(step.text);
    if (step.squares !== undefined) {
      bookList(step.squares, 0, 12, "Highlighted squares");
      ensure(
        step.squares.every(square) &&
          new Set(step.squares).size === step.squares.length,
        "Use distinct chess squares for highlights.",
      );
    }
    if (step.arrows !== undefined) {
      bookList(step.arrows, 0, 6, "Walkthrough arrows");
      const arrows = new Set();
      for (const arrow of step.arrows) {
        bookFields(arrow, ["from", "to"], "Walkthrough arrow");
        const key = arrow.from + "-" + arrow.to;
        ensure(
          square(arrow.from) &&
            square(arrow.to) &&
            arrow.from !== arrow.to &&
            !arrows.has(key),
          "Use distinct arrows with different starting and ending squares.",
        );
        arrows.add(key);
      }
    }
    ensure(
      step.text || step.squares?.length || step.arrows?.length,
      "Add an explanation, highlight or arrow to the step.",
    );
  }
}

function checkBoardTask(block, positions) {
  ensure(positions.has(block.position), "Task refers to an unknown position.");
  ensure(
    ["squares", "piece", "arrow"].includes(block.mode),
    "Unknown board task mode.",
  );
  prose(block.question);
  prose(block.feedback);
  if (block.hint !== undefined) prose(block.hint);
  const board = new Chess(positions.get(block.position));
  bookList(block.answers, 1, 16, "Accepted board answers");
  for (const answer of block.answers) {
    const min = block.mode === "arrow" ? 2 : 1;
    bookList(
      answer,
      min,
      block.mode === "squares" ? 16 : min,
      "Answer squares",
    );
    ensure(
      new Set(answer).size === answer.length,
      "Use different squares within an answer.",
    );
    for (const square of answer)
      ensure(
        typeof square === "string" && /^[a-h][1-8]$/.test(square),
        "Invalid answer square.",
      );
    if (block.mode === "piece")
      ensure(board.get(answer[0]), "Piece answer must contain a piece.");
  }
}
function layoutProgress(book) {
  const state = read("forked.layout." + book.id, { done: [] });
  const lessons = book.sections.flatMap((s) => s.lessons);
  return {
    ...state,
    total: lessons.length,
    count: lessons.filter((l) => state.done.includes(l.id)).length,
  };
}
