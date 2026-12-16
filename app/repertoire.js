async function setupRepertoire(enter) {
  const picker = get("findPosition");
  picker.onsubmit = (event) => event.preventDefault();
  get("positionStatus").textContent = "Indexing positions…";
  let index;
  try {
    index = await buildPositionsInBatches(catalog);
  } catch (error) {
    get("positionStatus").textContent =
      "Could not index this library. " + error.message;
    return;
  }
  const { positions, byId } = index;
  const tabs = [...get("repTabs").children],
    results = get("repResults"),
    status = get("positionStatus"),
    query = get("positionQuery");
  const pathKey = "forked.paths.v1";
  let paths = read(pathKey, [{ name: "My study path", steps: [] }]),
    activePath = read(pathKey + ".active", 0);
  if (!paths[activePath]) activePath = 0;
  const bookmarks = [];
  for (const b of catalog) {
    for (const mark of read(packKey(b.id) + ".marks", [])) {
      const item =
        mark.game != null
          ? b.games[mark.game]
          : b.chapters[mark.c]?.lines[mark.l];
      const ref = byId.get([b.id, item?.id, mark.n].join(":"));
      if (ref) bookmarks.push(ref);
    }
  }
  const initial =
    bookmarks[0] ||
    byId.get(
      [
        catalog[0].id,
        catalog[0].chapters[0].lines[0].id,
        catalog[0].start,
      ].join(":"),
    );
  let game = new Chess(),
    flip = false,
    tab = 0;
  function el(tag, text, parent = results) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function button(text, action, parent, title) {
    const node = el("button", text, parent);
    node.onclick = action;
    if (title) node.title = title;
    return node;
  }
  function message(text) {
    status.textContent = text;
  }
  function remember() {
    try {
      localStorage.setItem(pathKey + ".active", String(activePath));
    } catch {}
  }
  function commit() {
    try {
      localStorage.setItem(pathKey, JSON.stringify(paths));
      remember();
      return true;
    } catch {
      paths = read(pathKey, [{ name: "My study path", steps: [] }]);
      activePath = 0;
      message("Could not save this path. Check browser storage.");
      return false;
    }
  }
  function paint() {
    const board = get("repBoard"),
      cells = game.board().flat();
    if (flip) cells.reverse();
    board.replaceChildren();
    cells.forEach((piece, i) => {
      const cell = el("div", "", board),
        j = flip ? 63 - i : i;
      cell.className = (i + Math.floor(i / 8)) % 2 ? "dark" : "";
      if (i % 8 === 0) el("small", 8 - Math.floor(j / 8), cell);
      if (i >= 56) el("span", "abcdefgh"[j % 8], cell);
      if (piece) {
        const img = new Image();
        img.src =
          "assets/pieces/" + piece.color + piece.type.toUpperCase() + ".svg";
        img.alt =
          (piece.color === "w" ? "White " : "Black ") +
          names[piece.type] +
          " " +
          piece.square;
        cell.append(img);
      }
    });
    const history = game.history();
    get("repHistory").textContent =
      history.map((m, i) => (i % 2 ? "" : 1 + i / 2 + ". ") + m).join(" ") ||
      "";
    get("repPrev").disabled = !history.length;
    const matches = positions.get(positionKey(game.fen())) || [];
    const count = new Set(matches.map((x) => x.book.id)).size;
    message(
      (game.turn() === "w" ? "White" : "Black") +
        " to move · " +
        (matches.length
          ? matches.length +
            (matches.length === 1 ? " match in " : " matches in ") +
            count +
            (count === 1 ? " book" : " books")
          : "No matches in your library"),
    );
    draw(matches);
  }
  function focus(ref) {
    if (ref.type === "Exercise") game = new Chess(ref.fen);
    else {
      game = ref.params.start ? new Chess(ref.params.start) : new Chess();
      ref.item.moves.slice(0, ref.n).forEach((move) => game.move(move));
    }
    query.value = "";
    tab = 0;
    paint();
  }
  function open(ref) {
    if (ref.type === "Exercise") openExercise(ref.book, ref.item);
    else if (ref.type === "Lesson")
      location.hash = "#/" + ref.book.id + "/" + ref.params.lesson;
    else enter(ref.params, ref.book);
  }
  function source(ref, container, mode, index) {
    const row = el("section", "", container);
    const main = button("", () => open(ref), row, "Open original lesson");
    main.className = "repSource";
    el("b", ref.title, main);
    el(
      "small",
      ref.book.title +
        " · " +
        ref.type +
        (ref.type === "Exercise"
          ? ""
          : " · " + (ref.n ? "After " + ref.item.moves[ref.n - 1] : "Start")),
      main,
    );
    const actions = el("div", "", row);
    if (mode !== "explore") button("Compare", () => focus(ref), actions);
    const path = paths[activePath];
    if (mode === "path") {
      const step = path.steps[index];
      button(
        step.done ? "✓ Done" : "Mark done",
        () => {
          step.done = !step.done;
          commit();
          draw();
        },
        actions,
      );
      button(
        "↑",
        () => {
          path.steps.splice(index - 1, 0, path.steps.splice(index, 1)[0]);
          commit();
          draw();
        },
        actions,
        "Move earlier",
      ).disabled = !index;
      button(
        "Remove",
        () => {
          path.steps.splice(index, 1);
          commit();
          draw();
        },
        actions,
      );
    } else {
      const added = path.steps.some((s) => s.id === ref.id);
      button(
        added ? "In path" : "+ Path",
        () => {
          if (!added) {
            path.steps.push({ id: ref.id, done: false });
            if (!commit()) return;
          }
          tab = 2;
          draw();
        },
        actions,
        "Add to " + path.name,
      );
    }
  }
  function draw(matches = positions.get(positionKey(game.fen())) || []) {
    results.replaceChildren();
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(tab === i)));
    tabs[1].textContent = "Saved · " + bookmarks.length;
    if (tab === 1) {
      if (!bookmarks.length)
        el(
          "p",
          "Use Save on the study board to collect positions from any book here.",
        );
      bookmarks.forEach((ref) => source(ref, results, "saved"));
      return;
    }
    if (tab === 2) {
      const controls = el("div", "");
      controls.className = "pathControls";
      const select = el("select", "", controls);
      select.setAttribute("aria-label", "Active learning path");
      paths.forEach((p, i) => select.add(new Option(p.name, i)));
      select.selectedIndex = activePath;
      select.onchange = () => {
        activePath = select.selectedIndex;
        remember();
        draw();
      };
      button(
        "New path",
        () => {
          const name = prompt("Name your learning path")?.trim();
          if (!name) return;
          if (paths.some((p) => p.name === name)) {
            message("Choose a different path name.");
            return;
          }
          activePath = paths.push({ name, steps: [] }) - 1;
          commit();
          draw();
        },
        controls,
      );
      const path = paths[activePath],
        steps = path.steps;
      if (paths.length > 1)
        button(
          "Delete",
          () => {
            if (
              !confirm(
                "Delete the learning path “" +
                  path.name +
                  "”? Your bookmarks and course progress will stay intact.",
              )
            )
              return;
            paths.splice(activePath, 1);
            activePath = 0;
            commit();
            draw();
          },
          controls,
        );
      el(
        "p",
        steps.length
          ? steps.filter((s) => s.done).length +
              " / " +
              steps.length +
              " completed"
          : "Choose + Path in Explore or Saved to add lessons in the order you want to study.",
      );
      const next = steps.find((s) => !s.done && byId.has(s.id));
      if (next)
        button(
          "Continue path →",
          () => open(byId.get(next.id)),
          results,
        ).className = "pathContinue";
      steps.forEach(({ id }, i) => {
        const ref = byId.get(id);
        if (ref) source(ref, results, "path", i);
        else
          button("Remove unavailable lesson", () => {
            steps.splice(i, 1);
            commit();
            draw();
          });
      });
      return;
    }
    if (!matches.length) {
      el("p", "Try another move order or paste a FEN from a study board.");
      return;
    }
    const groups = new Map();
    for (const ref of matches) {
      const move =
        ref.type === "Exercise" ? "Exercise" : ref.next || "End of line";
      if (!groups.has(move)) groups.set(move, []);
      groups.get(move).push(ref);
    }
    el(
      "p",
      "Choose a move to advance. Expand its sources to open a lesson or add it to " +
        paths[activePath].name +
        ".",
    );
    for (const [move, refs] of groups) {
      const group = el("div", "");
      group.className = "repGroup";
      const head = el("div", "", group);
      if (refs[0].next && move !== "Exercise")
        button(
          move + " →",
          () => {
            game.move(move);
            query.value = "";
            paint();
          },
          head,
        );
      else el("b", move, head);
      const list = el("div", "", group);
      list.hidden = matches.length > 4;
      let shown = 0;
      const toggle = button(
        refs.length + (refs.length === 1 ? " source" : " sources"),
        () => {
          list.hidden = !list.hidden;
          toggle.setAttribute("aria-expanded", String(!list.hidden));
          if (!list.hidden && !shown) appendSources();
        },
        head,
      );
      toggle.setAttribute("aria-expanded", String(!list.hidden));
      function appendSources() {
        list.querySelector("button.more-sources")?.remove();
        for (const ref of refs.slice(shown, shown + 24))
          source(ref, list, "explore");
        shown += 24;
        if (shown < refs.length)
          button("Show more sources", appendSources, list).className =
            "more-sources";
      }
      if (!list.hidden) appendSources();
    }
  }
  tabs.forEach(
    (button, i) =>
      (button.onclick = () => {
        tab = i;
        paint();
      }),
  );
  get("findPosition").onsubmit = (e) => {
    e.preventDefault();
    const text = query.value.trim();
    try {
      const next = new Chess();
      if (text.includes("/")) {
        positionKey(text);
        next.load(text.split(/\s+/).join(" "));
      } else {
        const moves = text
          .replace(/\d+\.(?:\.\.)?/g, " ")
          .replace(/\d+…/g, " ")
          .trim();
        if (!moves) throw Error();
        for (const move of moves.split(/\s+/)) next.move(move);
      }
      game = next;
      tab = 0;
      paint();
    } catch {
      message(
        "Check the move order or FEN. The previous position is still shown.",
      );
    }
  };
  get("repStart").onclick = () => {
    game = new Chess();
    tab = 0;
    query.value = "";
    paint();
  };
  get("repPrev").onclick = () => {
    game.undo();
    tab = 0;
    query.value = "";
    paint();
  };
  get("repFlip").onclick = () => {
    flip = !flip;
    paint();
  };
  get("repFen").onclick = async () => {
    const fen = game.fen();
    try {
      await navigator.clipboard.writeText(fen);
      message("FEN copied.");
    } catch {
      query.value = fen;
      query.select();
      message("Copy the selected FEN.");
    }
  };
  focus(initial);
}
