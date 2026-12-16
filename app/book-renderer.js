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
    const { board, cells, draw: drawDiagram } = bookDiagram(parent, game);
    const steps = new Map((block.steps || []).map((step) => [step.ply, step]));
    const controls = bookElement(
      "div",
      undefined,
      parent,
      "book-board-controls",
    );
    let ply = 0;
    const previous = bookButton("← Previous", controls, () => seek(ply - 1));
    previous.setAttribute("aria-label", "Previous move");
    const label = bookElement("span", undefined, controls);
    label.setAttribute("aria-live", "polite");
    const next = bookButton("Next →", controls, () => seek(ply + 1));
    next.setAttribute("aria-label", "Next move");
    const moveNote =
      block.notes?.length || steps.size
        ? bookElement("p", "", parent, "book-move-note")
        : null;
    moveNote?.setAttribute("aria-live", "polite");
    let chapters;
    if (steps.size && block.moves.length) {
      board.tabIndex = 0;
      board.setAttribute(
        "aria-label",
        "Guided chessboard. Use left and right arrow keys to step through moves.",
      );
      board.onkeydown = (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        seek(ply + (event.key === "ArrowLeft" ? -1 : 1));
      };
      chapters = bookElement(
        "select",
        undefined,
        parent,
        "book-walkthrough-picker",
      );
      chapters.setAttribute("aria-label", "Jump to move");
      chapters.add(new Option("Starting position", 0));
      block.moves.forEach((move, index) => {
        chapters.add(
          new Option(
            index + 1 + " · " + move + (steps.has(index + 1) ? " · Note" : ""),
            index + 1,
          ),
        );
      });
      chapters.onchange = () => seek(Number(chapters.value));
    }
    controls.hidden = !block.moves.length;
    function seek(target) {
      if (target < 0 || target > block.moves.length || target === ply) return;
      const single = Math.abs(ply - target) === 1;
      let movement;
      while (ply > target) {
        const { from, to } = game.undo();
        movement = { from: to, to: from };
        ply--;
      }
      while (ply < target) movement = game.move(block.moves[ply++]);
      draw(single ? movement : null);
    }
    function draw(movement) {
      board
        .querySelectorAll(".book-walkthrough-arrow")
        .forEach((node) => node.remove());
      drawDiagram();
      const step = steps.get(ply);
      const highlights = new Set(step?.squares || []);
      for (const [square, cell] of cells)
        cell.classList.toggle(
          "book-walkthrough-highlight",
          highlights.has(square),
        );
      for (const { from, to } of step?.arrows || []) {
        const arrow = bookElement(
          "span",
          undefined,
          board,
          "book-task-arrow book-walkthrough-arrow",
        );
        arrow.setAttribute("aria-hidden", "true");
        boardArrow(arrow, from, to);
      }
      if (moveNote) {
        const cues = [];
        if (step?.squares?.length)
          cues.push("Highlighted squares " + step.squares.join(", ") + ".");
        if (step?.arrows?.length)
          cues.push(
            "Arrows " +
              step.arrows.map(({ from, to }) => from + " to " + to).join(", ") +
              ".",
          );
        const note = step?.text || block.notes?.[ply - 1];
        moveNote.textContent = [note, ...cues].filter(Boolean).join(" ");
        moveNote.hidden = !moveNote.textContent;
      }
      if (
        steps.size &&
        movement &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const from = cells.get(movement.from).getBoundingClientRect();
        const to = cells.get(movement.to).getBoundingClientRect();
        cells
          .get(movement.to)
          .querySelector("img")
          ?.animate(
            [
              {
                transform:
                  "translate(" +
                  (from.x - to.x) +
                  "px," +
                  (from.y - to.y) +
                  "px)",
              },
              { transform: "translate(0,0)" },
            ],
            { duration: 230, easing: "ease-out" },
          );
      }
      previous.disabled = ply === 0;
      next.disabled = ply === block.moves.length;
      if (chapters) chapters.value = ply;
      label.textContent =
        (block.moves[ply - 1] || "Start") +
        " · " +
        ply +
        " / " +
        block.moves.length;
    }
    draw();
  },
  "board-task": renderBoardTask,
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
function showLayoutBook(book, linkedId) {
  const root = get("layoutBook");
  root.hidden = false;
  root.replaceChildren(get("exercise"));
  const header = bookElement("header", undefined, root, "book-reader-header");
  const back = bookElement("a", "‹ Library", header);
  back.href = "#/library";
  bookElement("strong", book.title, header);
  if (book.id === "ruy-lopez") {
    const practice = bookElement("a", "Repertoire board", header);
    practice.href = "#ruy-lopez";
  }
  if (book.id !== "ruy-lopez")
    bookButton("Edit book", header, () => showBookEditor(book, current.id));
  bookButton("Verify", header, () =>
    showLayoutVerification(book, null, (id) => {
      location.hash = "#/" + book.id + "/" + id;
    }),
  );
  const exportButton = bookButton("Export .forked", header, () => {
    try {
      const archive = new Blob([encodeBookArchive(book)], {
        type: "application/zip",
      });
      downloadBlob(book.id + ".forked", archive);
    } catch (error) {
      exportStatus.textContent = error.message;
    }
  });
  const exportStatus = bookElement("span", "", header);
  exportStatus.setAttribute("role", "status");
  exportButton.after(exportStatus);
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
  const contents = bookElement("details", undefined, content, "book-contents");
  const summary = bookElement("summary", "Contents", contents);
  const navigation = bookElement("nav", undefined, contents, "book-navigation");
  navigation.setAttribute("aria-label", "Book contents");
  const lessonView = bookElement("section", undefined, content, "book-lesson");
  const state = layoutProgress(book);
  const practiceState = editionPracticeState(book);
  const completedLesson = (id) =>
    state.done.includes(id) || practiceState.done.includes(id);
  const lessons = book.sections.flatMap((section) => section.lessons);
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const compact = matchMedia("(max-width: 750px)");
  contents.open = !compact.matches;
  compact.addEventListener("change", () => {
    contents.open = !compact.matches;
  });

  const lessonUrl = (lesson) => "#/" + book.id + "/" + lesson.id;
  const resume =
    byId.get(state.last) || byId.get(practiceState.last) || lessons[0];
  let current = resume;

  function lessonLink(label, parent, lesson, className) {
    const link = bookElement("a", label, parent, className);
    link.href = lessonUrl(lesson);
    return link;
  }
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
  function renderContents() {
    const completed = lessons.filter((lesson) =>
      completedLesson(lesson.id),
    ).length;
    summary.textContent =
      "Contents · " + completed + " / " + lessons.length + " complete";
    navigation.replaceChildren();
    for (const section of book.sections) {
      bookElement("h2", section.title, navigation);
      for (const lesson of section.lessons) {
        const entry = lessonLink(
          (completedLesson(lesson.id) ? "✓ " : "") + lesson.title,
          navigation,
          lesson,
        );
        if (lesson === current) {
          entry.setAttribute("aria-current", "step");
          entry.addEventListener("click", () => {
            if (compact.matches) contents.open = false;
            lessonView.querySelector("h2").focus();
          });
        }
      }
    }
  }
  function render(focus, missing) {
    renderContents();
    lessonView.replaceChildren();
    if (missing) {
      const message = bookElement(
        "p",
        "This lesson link is unavailable in the installed revision. Your saved lesson is open.",
        lessonView,
      );
      message.setAttribute("role", "status");
    }
    const section = book.sections.find((item) =>
      item.lessons.includes(current),
    );
    const index = lessons.indexOf(current);
    bookElement(
      "p",
      section.title + " · Lesson " + (index + 1) + " of " + lessons.length,
      lessonView,
      "book-location",
    );
    const title = bookElement("h2", current.title, lessonView);
    title.tabIndex = -1;
    const share = bookButton("Copy lesson link", lessonView, async () => {
      const url = new URL(lessonUrl(current), location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        share.textContent = "Link copied";
      } catch {
        let field = lessonView.querySelector(".book-share-url");
        if (!field) {
          field = bookElement("input", undefined, lessonView, "book-share-url");
          field.setAttribute("aria-label", "Lesson link");
          field.readOnly = true;
          share.after(field);
        }
        field.value = url;
        field.focus();
        field.select();
      }
    });
    share.className = "book-share";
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
    const complete = completedLesson(current.id);
    const mark = bookButton(
      complete ? "✓ Completed" : "Mark complete",
      actions,
      () => {
        state.done.push(current.id);
        if (save()) {
          renderContents();
          mark.textContent = "✓ Completed";
          mark.disabled = true;
        } else {
          state.done.pop();
          mark.textContent = "Progress could not be saved";
        }
      },
    );
    mark.disabled = complete;
    if (index > 0)
      lessonLink(
        "← Previous lesson",
        actions,
        lessons[index - 1],
        "book-lesson-link",
      );
    if (index < lessons.length - 1)
      lessonLink(
        "Next lesson →",
        actions,
        lessons[index + 1],
        "book-lesson-link",
      );
    if (focus) title.focus();
  }
  function open(id, focus = true) {
    if (book.id === "ruy-lopez" && id === "lessons") id = undefined;
    const missing = id && !byId.has(id);
    current = id ? byId.get(id) || byId.get(state.last) || resume : resume;
    if (!missing) {
      state.last = current.id;
      save();
    }
    if (compact.matches) contents.open = false;
    document.title = current.title + " · " + book.title + " · Forked";
    render(focus, missing);
  }
  open(
    book.id === "ruy-lopez" && linkedId === "lessons" ? undefined : linkedId,
    Boolean(linkedId),
  );
  return open;
}
