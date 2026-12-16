const attributionLabels = {
  "author-recommendation": "Author recommendation",
  "game-move": "Played in the game",
  "ai-explanation": "AI teaching note",
  "engine-analysis": "Engine analysis",
  original: "Original teaching material",
};
function bookElement(tag, text, parent, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function bookButton(text, parent, action) {
  const node = bookElement("button", text, parent);
  node.onclick = action;
  return node;
}
const renderBookBlock = Object.freeze({
  text(block, parent) {
    if (block.heading) bookElement("h3", block.heading, parent);
    bookElement("p", block.text, parent, "book-prose");
    const credit = [attributionLabels[block.role], block.source]
      .filter(Boolean)
      .join(" · ");
    if (credit) bookElement("small", credit, parent);
  },
  chessboard(block, parent, book) {
    const game = new Chess(
      book.positions.find((p) => p.id === block.position).fen,
    );
    const board = bookElement("div", undefined, parent, "book-diagram");
    board.setAttribute("aria-label", "Chess position diagram");
    const cells = Array.from({ length: 64 }, () =>
      bookElement("div", undefined, board),
    );
    const controls = bookElement(
      "div",
      undefined,
      parent,
      "book-board-controls",
    );
    let ply = 0;
    const previous = bookButton("← Previous", controls, () => {
      game.undo();
      ply--;
      draw();
    });
    previous.setAttribute("aria-label", "Previous move");
    const label = bookElement("span", undefined, controls);
    label.setAttribute("aria-live", "polite");
    const next = bookButton("Next →", controls, () => {
      game.move(block.moves[ply++]);
      draw();
    });
    next.setAttribute("aria-label", "Next move");
    controls.hidden = !block.moves.length;
    function draw() {
      game
        .board()
        .flat()
        .forEach((piece, i) => {
          const cell = cells[i];
          const square = "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
          cell.className = (i + Math.floor(i / 8)) % 2 ? "dark" : "";
          cell.replaceChildren();
          if (i % 8 === 0 || i >= 56)
            bookElement(
              "small",
              i === 56 ? "a1" : i % 8 === 0 ? square[1] : square[0],
              cell,
            );
          if (!piece) return;
          const img = bookElement("img", undefined, cell);
          img.src =
            "assets/pieces/" + piece.color + piece.type.toUpperCase() + ".svg";
          img.alt =
            (piece.color === "w" ? "White " : "Black ") +
            names[piece.type] +
            " " +
            square;
        });
      previous.disabled = ply === 0;
      next.disabled = ply === block.moves.length;
      label.textContent =
        (block.moves[ply - 1] || "Start") +
        " · " +
        ply +
        " / " +
        block.moves.length;
    }
    draw();
  },
  quiz(block, parent) {
    bookElement("h3", block.question, parent);
    const options = bookElement("div", undefined, parent, "book-choices");
    const feedback = bookElement("p", "", parent);
    feedback.setAttribute("role", "status");
    block.choices.forEach((choice, i) =>
      bookButton(choice, options, () => {
        feedback.textContent =
          i === block.answer ? block.feedback : "Try another answer.";
        Array.from(options.children).forEach((option, index) =>
          option.setAttribute("aria-pressed", String(index === i)),
        );
      }).setAttribute("aria-pressed", "false"),
    );
  },
  exercise(block, parent, book) {
    bookButton(block.label, parent, () =>
      openExercise(
        book,
        book.exercises.find((e) => e.id === block.exercise),
      ),
    ).className = "book-primary";
  },
});
function showLayoutBook(book) {
  const root = get("layoutBook");
  root.hidden = false;
  root.replaceChildren(get("exercise"));
  const header = bookElement("header", undefined, root, "book-reader-header");
  const back = bookElement("a", "‹ Library", header);
  back.href = "#/library";
  bookElement("strong", book.title, header);
  bookButton("Export book", header, () => saveFile(book.id + ".json", book));
  const main = bookElement("main", undefined, root, "book-reader");
  const info = bookElement(
    "section",
    undefined,
    main,
    "book-identity tone" + book.cover.tone,
  );
  bookElement("small", book.category, info);
  bookElement("h1", book.title, info);
  bookElement("p", book.author + " · " + book.introduction, info);
  const content = bookElement("div", undefined, main, "book-content");
  const navigation = bookElement(
    "aside",
    undefined,
    content,
    "book-navigation",
  );
  navigation.setAttribute("aria-label", "Book contents");
  const lessonView = bookElement("article", undefined, content);
  const state = layoutProgress(book);
  const lessons = book.sections.flatMap((s) => s.lessons);
  let current = lessons.find((l) => l.id === state.last) || lessons[0];
  function save() {
    try {
      localStorage.setItem(
        "forked.layout." + book.id,
        JSON.stringify({ last: current.id, done: state.done }),
      );
      return true;
    } catch {
      return false;
    }
  }
  function render(focus = false) {
    navigation.replaceChildren();
    for (const section of book.sections) {
      bookElement("h2", section.title, navigation);
      for (const lesson of section.lessons) {
        const entry = bookButton(
          (state.done.includes(lesson.id) ? "✓ " : "") + lesson.title,
          navigation,
          () => {
            current = lesson;
            save();
            render(true);
          },
        );
        if (lesson === current) entry.setAttribute("aria-current", "step");
      }
    }
    lessonView.replaceChildren();
    const title = bookElement("h2", current.title, lessonView);
    title.tabIndex = -1;
    const blocks = bookElement(
      "div",
      undefined,
      lessonView,
      "book-blocks book-" + current.layout,
    );
    for (const block of current.blocks)
      renderBookBlock[block.component](
        block,
        bookElement(
          "section",
          undefined,
          blocks,
          "book-block book-component-" + block.component,
        ),
        book,
      );
    const actions = bookElement("div", undefined, lessonView, "book-actions");
    const complete = state.done.includes(current.id);
    const mark = bookButton(
      complete ? "✓ Completed" : "Mark complete",
      actions,
      () => {
        state.done.push(current.id);
        if (save()) render();
        else {
          state.done.pop();
          mark.textContent = "Progress could not be saved";
        }
      },
    );
    mark.disabled = complete;
    const next = lessons[lessons.indexOf(current) + 1];
    if (next)
      bookButton("Next lesson →", actions, () => {
        current = next;
        save();
        render(true);
      });
    if (focus) title.focus();
  }
  render();
  document.title = book.title + " · Forked";
}
