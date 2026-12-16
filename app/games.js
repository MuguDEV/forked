function library() {
  panel(
    "Master games",
    "<p>Follow the opening into the middlegame. Use the key positions under the board to jump between annotated decisions.</p><div id=library></div>",
  );
  games.forEach((g) => {
    let b = document.createElement("button");
    b.className = "entry";
    b.innerHTML =
      "<div><label>" +
      data[g.c].name +
      "</label><h3>" +
      g.who +
      "</h3><small>" +
      g.event +
      "</small></div>" +
      icon(ChevronRight);
    b.onclick = () => {
      popup().close();
      practice = false;
      topic = false;
      master = g;
      c = g.c;
      l = g.l;
      go(g.start);
      reveal();
      window.scrollTo(0, 0);
    };
    $("library").append(b);
  });
}
function labelMove(k, ms = moves) {
  return Math.ceil(k / 2) + (k % 2 ? ". " : "… ") + ms[k - 1];
}
function masterHead() {
  $("head").innerHTML =
    "<label>MASTER GAME</label><h2>" +
    master.who +
    "</h2><small>" +
    master.event +
    "</small><div class=row><button id=return>Back to study</button><button id=other>Games</button></div>";
  $("return").onclick = () => {
    let k = master.start;
    master = null;
    go(k);
  };
  $("other").onclick = library;
  $("forks").innerHTML = "<button id=fork>Key positions</button><div></div>";
  $("fork").onclick = library;
  for (let k of Object.keys(master.notes)) {
    let b = document.createElement("button");
    b.textContent = labelMove(+k);
    b.className = n == k ? "chosen" : "";
    b.onclick = () => go(+k);
    $("forks").lastChild.append(b);
  }
  let b = $("forks").querySelector(".chosen");
  if (b) $("forks").lastChild.scrollLeft = b.offsetLeft - 140;
}
function gameTip() {
  if (master.notes[n]) return master.notes[n];
  if (n < master.start) return explain();
  let k = Object.keys(master.notes)
    .map(Number)
    .filter((x) => x < n)
    .pop();
  return "From " + labelMove(k) + " · " + master.notes[k];
}
