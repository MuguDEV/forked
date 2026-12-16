function board() {
  let last = played.at(-1),
    targets = sel
      ? game.moves({ square: sel, verbose: true }).map((x) => x.to)
      : [];
  $("board").innerHTML = Array.from({ length: 64 }, (_, i) => {
    let j = flip ? 63 - i : i,
      f = "abcdefgh"[j % 8],
      r = 8 - Math.floor(j / 8),
      s = f + r,
      p = game.get(s);
    return (
      '<button data-s="' +
      s +
      '" aria-label="' +
      s +
      '" class="' +
      (((i % 8) + Math.floor(i / 8)) % 2 ? "dark " : "") +
      ([last?.from, last?.to].includes(s) ? "last " : "") +
      (sel === s ? "sel " : "") +
      (targets.includes(s) ? "dot" : "") +
      '">' +
      (i % 8 ? "" : "<i>" + r + "</i>") +
      (i < 56 ? "" : "<u>" + f + "</u>") +
      (p
        ? '<img draggable=false src="' +
          pieces[p.color + p.type.toUpperCase()] +
          '">'
        : "") +
      "</button>"
    );
  }).join("");
}
function act(s) {
  if (n === moves.length || (practice && opponent())) return;
  if (timer) {
    stop();
    render();
  }
  if (game.get(s)?.color === game.turn()) {
    sel = s === sel ? "" : s;
    board();
    return;
  }
  if (!sel) return;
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
  if (!b || (timer && practice)) return;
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
    e.target.tagName === "SELECT" ||
    document.querySelector("#reader dialog[open]")
  )
    return;
  if (!master && e.key === "v")
    choose(n >= initial && options(n).size ? n : undefined);
  if (["ArrowLeft", "ArrowRight"].includes(e.key))
    go(n + (e.key === "ArrowLeft" ? -1 : 1));
};

document.onpointercancel = () => {
  if (drag?.img) drag.img.style.cssText = "";
  drag = null;
};
