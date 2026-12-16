function snapshot() {
  let cells = game.board().flat();
  if (flip) cells.reverse();
  return (
    "<div class=mini>" +
    cells
      .map(
        (p, i) =>
          '<div class="' +
          ((i + Math.floor(i / 8)) % 2 ? "brown" : "") +
          '">' +
          (p
            ? '<img src="' + pieces[p.color + p.type.toUpperCase()] + '">'
            : "") +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
function focusPoint() {
  let last = played.at(-1);
  if (!last) return "";
  let names = {
    p: "pawn",
    n: "knight",
    b: "bishop",
    r: "rook",
    q: "queen",
    k: "king",
  };
  let targets = [],
    support = [],
    threat = [];
  for (let p of game.board().flat().filter(Boolean)) {
    if (game.attackers(p.square, last.color).includes(last.to)) {
      let desc = names[p.type] + " on " + p.square;
      if (p.color !== last.color) targets.push(desc);
      else if (
        ["d4", "e4", "e5", "d5", "c6", "f3", "f6", "b5", "d6"].includes(
          p.square,
        )
      )
        support.push(desc);
    }
  }
  let who = last.color === "w" ? "White" : "Black";
  if (targets.length)
    threat.push(
      who +
        "’s " +
        names[last.piece] +
        " on " +
        last.to +
        " attacks the " +
        targets.join(" and the ") +
        ".",
    );
  if (support.length)
    threat.push(
      "From " +
        last.to +
        " the " +
        names[last.piece] +
        " covers the " +
        support.join(" and the ") +
        ".",
    );
  let guards = game.attackers(last.to, last.color),
    att = game.attackers(last.to, game.turn());
  if (att.length && last.piece !== "k")
    threat.push(
      "Before exchanging on " +
        last.to +
        ", count the attackers (" +
        att.join(", ") +
        ") and defenders (" +
        (guards.join(", ") || "none") +
        "). Check for pins and checks before trusting the count.",
    );
  return threat.length ? "<p>" + threat.join(" ") + "</p>" : "";
}
function deep() {
  let [title, why, sample, q, answer] = essays[c];
  let next = moves
    .slice(n, n + 6)
    .map((m, i) => labelMove(n + i + 1))
    .join("  ");
  let choices = options(n);
  panel(
    "Position lesson",
    "<label>" +
      data[c].name +
      " · " +
      (n ? labelMove(n) : "Start") +
      "</label><div class=spot>" +
      snapshot() +
      "<div><h3>" +
      (master ? "Game commentary" : "Why this move?") +
      "</h3><p>" +
      (master ? gameTip() : explain()) +
      "</p></div></div>" +
      focusPoint() +
      (next
        ? "<div class=callout><label>" +
          (master ? "GAME CONTINUATION" : "SELECTED LINE") +
          "</label><p>" +
          next +
          "</p>" +
          (!master && choices.size > 1
            ? "<small>Compare " +
              [...choices.keys()].filter((x) => x !== moves[n]).join(", ") +
              " from this position.</small>"
            : "") +
          "</div>"
        : "") +
      "<div id=compare></div><h3>" +
      title +
      "</h3><p>" +
      why +
      "</p><h3>Compare the plans</h3><p>" +
      sample +
      "</p><details><summary>" +
      q +
      "</summary><p>" +
      answer +
      "</p></details><p><small>Chapter " +
      (c + 1) +
      " · " +
      active.title +
      ". The chapter examples may follow a different branch.</small></p><button class=cta id=studyBack>Return to board</button>",
  );
  if (!master && choices.size > 1) {
    for (let [m, a] of choices) {
      let item = document.createElement("details");
      let text = data[a.i].lines[a.j].notes?.[n] || plans[a.i];
      item.innerHTML =
        "<summary>" +
        labelMove(n + 1, a.moves) +
        " · " +
        data[a.i].name +
        "</summary><p>" +
        text +
        "</p><button>Play " +
        m +
        " →</button>";
      item.querySelector("button").onclick = () => {
        popup().close();
        switchTo(a, n + 1);
      };
      $("compare").append(item);
    }
  }
  $("studyBack").onclick = () => popup().close();
}
