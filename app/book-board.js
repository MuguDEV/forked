function bookDiagram(parent, game, onSelect) {
  const board = bookElement("div", undefined, parent, "book-diagram");
  board.setAttribute("role", "group");
  board.setAttribute(
    "aria-label",
    onSelect ? "Choose squares on the chessboard" : "Chess position diagram",
  );
  const cells = new Map();
  for (let rank = 8; rank >= 1; rank--) {
    for (const file of "abcdefgh") {
      const square = file + rank;
      const cell = bookElement(
        onSelect ? "button" : "div",
        undefined,
        board,
        "book-square",
      );
      cell.classList.toggle("dark", (rank + file.charCodeAt(0)) % 2 === 0);
      if (onSelect) {
        cell.type = "button";
        cell.onclick = () => onSelect(square);
        cell.setAttribute("aria-pressed", "false");
      }
      cells.set(square, cell);
    }
  }
  function draw() {
    for (const [square, cell] of cells) {
      const piece = game.get(square);
      const [file, rank] = square;
      const pieceName = piece
        ? (piece.color === "w" ? "White " : "Black ") + names[piece.type]
        : "";
      cell.replaceChildren();
      if (file === "a" || rank === "1")
        bookElement(
          "small",
          square === "a1" ? square : file === "a" ? rank : file,
          cell,
        );
      if (onSelect)
        cell.setAttribute(
          "aria-label",
          square + (piece ? " " + pieceName : ""),
        );
      if (piece) {
        const image = bookElement("img", undefined, cell);
        image.src =
          "assets/pieces/" + piece.color + piece.type.toUpperCase() + ".svg";
        image.alt = onSelect ? "" : pieceName + " " + square;
      }
    }
  }
  draw();
  return { board, cells, draw };
}
function boardArrow(element, from, to) {
  const point = ([file, rank]) => [
    ("abcdefgh".indexOf(file) + 0.5) * 12.5,
    (8.5 - Number(rank)) * 12.5,
  ];
  const [x, y] = point(from),
    [endX, endY] = point(to);
  element.style.left = x + "%";
  element.style.top = y + "%";
  element.style.width = Math.hypot(endX - x, endY - y) + "%";
  element.style.transform =
    "translateY(-50%) rotate(" + Math.atan2(endY - y, endX - x) + "rad)";
}
function matchBoardAnswer(mode, selected, answers) {
  return answers.some(
    (answer) =>
      selected.length === answer.length &&
      answer.every((square, index) =>
        mode === "squares"
          ? selected.includes(square)
          : selected[index] === square,
      ),
  );
}
function renderBoardTask(task, parent, book) {
  const game = new Chess(
    book.positions.find(({ id }) => id === task.position).fen,
  );
  bookElement("h3", task.question, parent);
  const instructions = {
    piece: "Select one piece, then check your answer.",
    squares: "Select the squares, then check your answer.",
    arrow: "Select the starting square, then the destination.",
  };
  bookElement("p", instructions[task.mode], parent, "book-task-instructions");
  let selected = [];
  const { board, cells } = bookDiagram(parent, game, (square) => {
    if (task.mode === "piece") {
      if (!game.get(square)) {
        response.textContent = "Choose a square with a piece.";
        return;
      }
      selected = [square];
    } else if (task.mode === "arrow") {
      selected =
        selected.length !== 1
          ? [square]
          : selected[0] === square
            ? []
            : [...selected, square];
    } else if (selected.includes(square))
      selected = selected.filter((item) => item !== square);
    else selected.push(square);
    response.textContent = "";
    update();
  });
  const arrow =
    task.mode === "arrow"
      ? bookElement("span", undefined, board, "book-task-arrow")
      : null;
  if (arrow) arrow.setAttribute("aria-hidden", "true");
  const choices = bookElement("p", "", parent, "book-task-selection");
  choices.setAttribute("aria-live", "polite");
  const controls = bookElement("div", undefined, parent, "book-board-controls");
  const check = bookButton("Check answer", controls, () => {
    response.textContent = matchBoardAnswer(task.mode, selected, task.answers)
      ? "Correct. " + task.feedback
      : "Try again. " + instructions[task.mode];
  });
  if (task.hint)
    bookButton("Hint", controls, () => {
      response.textContent = task.hint;
    });
  const reset = bookButton("Clear", controls, () => {
    selected = [];
    response.textContent = "";
    update();
  });
  const response = bookElement("p", "", parent, "book-task-response");
  response.setAttribute("role", "status");
  function update() {
    for (const [square, cell] of cells)
      cell.setAttribute("aria-pressed", String(selected.includes(square)));
    choices.textContent = selected.length
      ? "Selected " + selected.join(task.mode === "arrow" ? " → " : ", ")
      : "No selection yet";
    if (arrow) {
      arrow.hidden = selected.length !== 2;
      if (!arrow.hidden) boardArrow(arrow, selected[0], selected[1]);
    }
    check.disabled =
      !selected.length || (task.mode === "arrow" && selected.length !== 2);
    reset.disabled = !selected.length;
  }
  update();
}
