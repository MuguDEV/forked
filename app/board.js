// Keep squares mounted. Hints and selection must never change piece geometry.
let hintUsed = false,
  hintVisible = false;
const squares = Array.from({ length: 64 }, (_, i) => {
  const cell = document.createElement("button");
  cell.className = ((i % 8) + Math.floor(i / 8)) % 2 ? "dark" : "";
  if (!(i % 8)) cell.append(document.createElement("i"));
  if (i >= 56) cell.append(document.createElement("u"));
  return cell;
});
$("board").replaceChildren(...squares);
function board() {
  const last = played.at(-1);
  const targets = new Set(
    sel ? game.moves({ square: sel, verbose: true }).map((m) => m.to) : [],
  );
  squares.forEach((cell, i) => {
    const j = flip ? 63 - i : i,
      file = "abcdefgh"[j % 8],
      rank = 8 - Math.floor(j / 8),
      sq = file + rank;
    if (cell.dataset.s !== sq) {
      cell.dataset.s = sq;
      cell.setAttribute("aria-label", sq);
      if (i % 8 === 0) cell.querySelector("i").textContent = rank;
      if (i >= 56) cell.querySelector("u").textContent = file;
    }
    cell.classList.toggle("last", sq === last?.from || sq === last?.to);
    cell.classList.toggle("sel", sq === sel);
    cell.classList.toggle("dot", targets.has(sq));
    const piece = game.get(sq);
    const src = piece ? pieces[piece.color + piece.type.toUpperCase()] : null;
    const old = cell.querySelector("img");
    if (src === old?.getAttribute("src")) return;
    old?.remove();
    if (src) {
      const img = new Image();
      img.draggable = false;
      img.src = src;
      img.alt = "";
      cell.append(img);
    }
  });
  drawHint();
}
function act(s) {
  if (n === moves.length || (practice && opponent())) return;
  if (timer) {
    stop();
    render();
  }
  const wasHint = hintVisible && practice && sel === s;
  hintVisible = false;
  if (game.get(s)?.color === game.turn()) {
    sel = s === sel && !wasHint ? "" : s;
    board();
    return;
  }
  if (!sel) {
    drawHint();
    return;
  }
  let m = game
    .moves({ square: sel, verbose: true })
    .find((x) => x.to === s && (!x.promotion || x.san === moves[n]));
  if (m?.san === moves[n]) go(n + 1);
  else if (m && !practice && !master && options(n).has(m.san))
    switchTo(options(n).get(m.san), n + 1);
  else {
    if (m && practice) record(m.san);
    if (m) attempt = m.san;
    msg = m
      ? "That move is outside this line. Try again."
      : "That move is illegal. Try again.";
    sel = "";
    board();
    note();
  }
}
$("board").onpointerdown = (e) => {
  let b = e.target.closest("button");
  if (!b || e.button !== 0 || !e.isPrimary || (timer && practice)) return;
  if (timer) {
    stop();
    render();
  }
  finishMotion();
  drag = {
    s: b.dataset.s,
    img:
      game.get(b.dataset.s)?.color === game.turn()
        ? b.querySelector("img")
        : null,
    x: e.clientX,
    y: e.clientY,
  };
};
document.onpointermove = (e) => {
  if (drag?.img)
    drag.img.style.cssText =
      "z-index:5;transform:translate(" +
      (e.clientX - drag.x) +
      "px," +
      (e.clientY - drag.y) +
      "px)";
};
document.onpointerup = (e) => {
  if (!drag) return;
  let s = document.elementFromPoint(e.clientX, e.clientY)?.closest("button")
    ?.dataset.s;
  if (drag.img) drag.img.style.cssText = "";
  if (s) {
    if (s !== drag.s && game.get(drag.s)?.color === game.turn()) sel = drag.s;
    dragged = s !== drag.s;
    act(s);
    dragged = false;
  }
  drag = null;
};
$("board").onclick = (e) => {
  if (!e.detail) act(e.target.dataset.s);
};
document.onkeydown = (e) => {
  if (
    $("drawer").open ||
    $("panel").open ||
    $("chooser").open ||
    practice ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    drag ||
    e.target.matches("input,textarea,[contenteditable]") ||
    e.target.tagName === "SELECT" ||
    document.querySelector("#reader dialog[open]")
  )
    return;
  if (!master && e.key === "v")
    choose(n >= initial && options(n).size ? n : undefined);
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    const next = n + (e.key === "ArrowLeft" ? -1 : 1);
    if (next >= 0 && next <= moves.length) go(next, false, e.repeat);
  }
};

document.onpointercancel = () => {
  if (drag?.img) drag.img.style.cssText = "";
  drag = null;
};
