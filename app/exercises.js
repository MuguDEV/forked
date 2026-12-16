const exerciseTypes = {
  strategy: "Strategy",
  endgame: "Endgame",
  tactics: "Tactics",
};
function skillKey(book) {
  return "forked.skills." + book.id;
}
function skillSignature(e) {
  return JSON.stringify([e.fen, e.moves, e.options, e.correct]);
}
function showExercises(book) {
  const lessons = book.exercises || [],
    progress = read(skillKey(book), {});
  for (const id of ["homeSkills", "trainSkills"]) {
    const root = get(id);
    root.replaceChildren();
    for (const [type, name] of Object.entries(exerciseTypes)) {
      const group = lessons.filter((e) => e.type === type);
      if (!group.length) continue;
      const solved = (e) => progress[e.id] === skillSignature(e);
      const button = document.createElement("button");
      button.innerHTML =
        '<img alt="" src="assets/pieces/b' +
        { strategy: "B", endgame: "K", tactics: "N" }[type] +
        '.svg"><span><b>' +
        name +
        "</b><small>" +
        group.filter(solved).length +
        " / " +
        group.length +
        " solved</small></span> →";
      button.onclick = () =>
        openExercise(book, group.find((e) => !solved(e)) || group[0]);
      root.append(button);
    }
  }
}
function openExercise(book, initial, daily = null) {
  const dialog = get("exercise"),
    board = get("exerciseBoard"),
    pick = get("exercisePick"),
    response = get("response"),
    choices = get("choices");
  const lessons = daily ? [initial] : book.exercises;
  pick.hidden = !!daily;
  get("dailySkip").hidden = !daily;
  get("dailySkip").onclick = daily?.skip || null;
  get("nextSkill").textContent = daily
    ? daily.last
      ? "See summary →"
      : "Next position →"
    : "Next lesson →";
  get("retry").hidden = false;
  let lesson,
    game,
    flip,
    ply,
    selected,
    waiting,
    locked,
    timer,
    drag,
    replayPly;
  pick.replaceChildren(...lessons.map((e) => new Option(e.title, e.id)));
  pick.onchange = () => begin(lessons.find((e) => e.id === pick.value));
  dialog.onclose = () => clearTimeout(timer);
  const cells = Array.from({ length: 64 }, () =>
    document.createElement("button"),
  );
  board.replaceChildren(...cells);
  function paint(move) {
    const possible = selected
      ? game.moves({ square: selected, verbose: true })
      : [];
    const prev =
      move &&
      cells
        .find((el) => el.dataset.square === move.from)
        ?.getBoundingClientRect();
    cells.forEach((el, i) => {
      const j = flip ? 63 - i : i,
        square = "abcdefgh"[j % 8] + (8 - Math.floor(j / 8)),
        piece = game.get(square);
      el.dataset.square = square;
      el.dataset.file = i >= 56 ? square[0] : "";
      el.dataset.rank = i % 8 === 0 ? square[1] : "";
      el.setAttribute(
        "aria-label",
        square +
          (piece
            ? " " +
              (piece.color === "w" ? "white " : "black ") +
              names[piece.type]
            : ""),
      );
      el.className = [
        (i + Math.floor(i / 8)) % 2 ? "dark" : "",
        square === selected ? "picked" : "",
        possible.some((m) => m.to === square) ? "target" : "",
        move && [move.from, move.to].includes(square) ? "recent" : "",
      ].join(" ");
      if (!piece) {
        el.replaceChildren();
        return;
      }
      const src =
        "assets/pieces/" + piece.color + piece.type.toUpperCase() + ".svg";
      if (el.firstChild?.getAttribute("src") === src) return;
      el.replaceChildren();
      const img = new Image();
      img.alt = "";
      img.draggable = false;
      img.src = src;
      el.append(img);
      if (
        prev &&
        move.to === square &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const rect = el.getBoundingClientRect();
        img.animate(
          [
            {
              transform:
                "translate(" +
                (prev.x - rect.x) +
                "px," +
                (prev.y - rect.y) +
                "px)",
            },
            { transform: "none" },
          ],
          { duration: 260, easing: "ease-out" },
        );
      }
    });
    get("exerciseMoves").textContent = game
      .history({ verbose: true })
      .map(
        (m, i) =>
          (m.color === "w"
            ? m.before.split(" ")[5] + "."
            : i === 0
              ? m.before.split(" ")[5] + "…"
              : "") + m.san,
      )
      .join(" ");
  }
  function buttons(items, act) {
    choices.replaceChildren(
      ...items.map((text, i) => {
        const b = document.createElement("button");
        b.textContent = text;
        b.onclick = () => act(i);
        return b;
      }),
    );
  }
  function begin(e) {
    clearTimeout(timer);
    lesson = e;
    game = new Chess(e.fen);
    flip = game.turn() === "b";
    ply = 0;
    selected = null;
    drag = null;
    locked = false;
    waiting = e.type === "strategy";
    pick.value = e.id;
    get("exerciseType").textContent = daily?.label || exerciseTypes[e.type];
    get("exerciseTitle").textContent = e.title;
    get("exercisePrompt").textContent = e.prompt;
    get("exerciseTurn").textContent = (flip ? "Black" : "White") + " to move";
    get("exerciseSource").textContent = e.source;
    get("replaySkill").hidden = true;
    dialog.scrollTop = 0;
    get("nextSkill").hidden = true;
    get("clue").hidden = false;
    choices.replaceChildren();
    response.textContent = waiting
      ? "Choose a plan, then play it on the board."
      : "Play your move on the board.";
    if (waiting)
      buttons(e.options, (i) => {
        response.textContent = e.feedback[i];
        if (i === e.correct) {
          waiting = false;
          choices.replaceChildren();
        }
      });
    paint();
  }
  function replayLabel() {
    get("plyCount").textContent =
      replayPly + " / " + lesson.moves.length + " moves";
    get("previousPly").disabled = replayPly === 0;
    get("followingPly").disabled = replayPly === lesson.moves.length;
  }
  get("previousPly").onclick = () => {
    const m = game.undo();
    replayPly--;
    paint({ from: m.to, to: m.from });
    replayLabel();
  };
  get("followingPly").onclick = () => {
    paint(game.move(lesson.moves[replayPly++]));
    replayLabel();
  };
  function play(m) {
    choices.replaceChildren();
    selected = null;
    if (m.san !== lesson.moves[ply]) {
      daily?.miss(m.san);
      const test = new Chess(game.fen());
      test.move(m.san);
      response.textContent = test.isStalemate()
        ? m.san +
          " leaves no legal move and no check. That’s stalemate. Try another piece."
        : m.san + " is legal. Try a different move for this exercise.";
      paint();
      return;
    }
    const played = game.move(m.san);
    ply++;
    paint(played);
    locked = true;
    if (ply === lesson.moves.length) {
      get("exerciseTurn").textContent = "Solved";
      get("replaySkill").hidden = false;
      replayPly = ply;
      replayLabel();
      response.textContent = lesson.explanation;
      get("clue").hidden = true;
      get("nextSkill").hidden = false;
      if (daily) {
        get("retry").hidden = true;
        get("dailySkip").hidden = true;
        daily.solve();
        return;
      }
      const key = skillKey(book);
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            ...read(key, {}),
            [lesson.id]: skillSignature(lesson),
          }),
        );
      } catch {
        response.textContent += " Progress could not be saved.";
      }
      showExercises(book);
      return;
    }
    response.textContent = "Correct. Watch the reply.";
    timer = setTimeout(() => {
      const reply = game.move(lesson.moves[ply++]);
      paint(reply);
      locked = false;
      response.textContent =
        "Your move. " + (lesson.moves.length - ply + 1) / 2 + " left.";
    }, 480);
  }
  function act(s) {
    if (locked || !s) return;
    if (waiting) {
      response.textContent = "Choose a plan before moving a piece.";
      return;
    }
    if (game.get(s)?.color === game.turn()) {
      choices.replaceChildren();
      selected = selected === s ? null : s;
      paint();
      return;
    }
    if (!selected) return;
    const legal = game
      .moves({ square: selected, verbose: true })
      .filter((m) => m.to === s);
    choices.replaceChildren();
    if (!legal.length) {
      response.textContent =
        "That piece cannot move there. Try a highlighted square.";
      return;
    }
    if (legal.length === 1) play(legal[0]);
    else
      buttons(
        legal.map((m) => names[m.promotion]),
        (i) => play(legal[i]),
      );
  }
  for (const cell of cells) {
    cell.onpointerdown = (e) => {
      drag = null;
      if (locked || waiting || e.button !== 0) return;
      drag = cell.dataset.square;
      cell.setPointerCapture(e.pointerId);
    };
    cell.onpointerup = (e) => {
      if (!drag) return;
      const to = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-square]")?.dataset.square;
      if (to && drag !== to && game.get(drag)?.color === game.turn())
        selected = drag;
      drag = null;
      act(to);
    };
    cell.onpointercancel = () => (drag = null);
    cell.onclick = (e) => {
      if (!e.detail) act(cell.dataset.square);
    };
  }
  get("retry").onclick = () => begin(lesson);
  get("nextSkill").onclick = daily
    ? daily.next
    : () => begin(lessons[(lessons.indexOf(lesson) + 1) % lessons.length]);
  get("clue").onclick = () => {
    if (!locked) {
      daily?.miss("Hint");
      response.textContent = lesson.hints[ply / 2];
    }
  };
  begin(initial);
  if (!dialog.open) dialog.showModal();
}
