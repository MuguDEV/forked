// Track each piece by its original square through captures, promotions and castling.
let speed = read("forked.speed", 1);
function setSpeed() {
  $("speed").textContent = speed + "×";
  $("speed").title = "Animation and autoplay speed · click to change";
}
setSpeed();
$("speed").onclick = () => {
  speed = { 1: 1.5, 1.5: 2, 2: 0.75, 0.75: 1 }[speed] || 1;
  try {
    localStorage.setItem("forked.speed", JSON.stringify(speed));
  } catch {}
  setSpeed();
};
function identities(history) {
  const map = new Map();
  for (const f of "abcdefgh") for (const r of "1278") map.set(f + r, f + r);
  function movePiece(from, to) {
    const id = map.get(from);
    map.delete(from);
    map.set(to, id);
  }
  for (const m of history) {
    movePiece(m.from, m.to);
    if (m.flags.includes("e")) map.delete(m.to[0] + m.from[1]);
    let rank = m.from[1];
    if (m.flags.includes("k")) movePiece("h" + rank, "f" + rank);
    if (m.flags.includes("q")) movePiece("a" + rank, "d" + rank);
  }
  return map;
}
function finishMotion() {
  const board = $("board");
  const running = board.getAnimations({ subtree: true });
  for (const effect of running) effect.cancel();
  board.querySelectorAll(".leaving").forEach((node) => node.remove());
  return running.length > 0;
}
function captureFrame() {
  const interrupted = finishMotion();
  if (!game) return null;
  const history = played.slice(),
    ids = identities(history),
    pieces = new Map();
  for (const node of $("board").querySelectorAll("button img")) {
    const sq = node.parentNode.dataset.s;
    pieces.set(ids.get(sq), { sq, node, rect: node.getBoundingClientRect() });
  }
  return { history, pieces, interrupted };
}
function animate(prev, rotating = false, instant = false) {
  if (!prev) return;
  const history = played.slice(),
    back = prev.history.length > history.length;
  const last = (back ? prev.history : history).at(-1);
  if (!rotating && last && prev.history.length !== history.length) tick(last);
  // Scrubbing shouldn't replay several turns at once or restart an unfinished slide.
  if (!rotating) {
    const shorter = back ? history : prev.history,
      longer = back ? prev.history : history;
    if (
      instant ||
      prev.interrupted ||
      longer.length - shorter.length !== 1 ||
      !shorter.every((m, i) => m.san === longer[i].san)
    )
      return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ids = identities(history),
    target = $("board").getBoundingClientRect();
  const duration = (rotating ? 450 : 330) / speed;
  const frames = [];
  for (const node of $("board").querySelectorAll("button img")) {
    let sq = node.parentNode.dataset.s,
      id = ids.get(sq),
      old = prev.pieces.get(id);
    prev.pieces.delete(id);
    if (!old) {
      node.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: duration * 0.6,
      });
      continue;
    }
    if (dragged && last?.from === old.sq) continue;
    let dst = node.getBoundingClientRect(),
      x = old.rect.left - dst.left,
      y = old.rect.top - dst.top;
    if (Math.abs(x) + Math.abs(y) < 0.5) continue;
    frames.push([node, x, y]);
  }
  for (let [node, x, y] of frames) {
    node.animate(
      [
        { transform: "translate3d(" + x + "px," + y + "px,0)", zIndex: 4 },
        { transform: "translate3d(0,0,0)", zIndex: 4 },
      ],
      { duration, easing: "cubic-bezier(.22,.64,.24,1)" },
    );
  }
  for (let { node, rect } of prev.pieces.values()) {
    let ghost = node.cloneNode();
    ghost.className = "leaving";
    ghost.style.cssText =
      "position:absolute;pointer-events:none;left:" +
      (rect.left - target.left) +
      "px;top:" +
      (rect.top - target.top) +
      "px;width:" +
      rect.width +
      "px";
    $("board").append(ghost);
    let fade = ghost.animate(
      [{ opacity: 1 }, { opacity: 0, transform: "scale(.82)" }],
      {
        duration: duration * 0.48,
        delay: dragged ? 0 : duration * 0.19,
        fill: "forwards",
      },
    );
    fade.onfinish = () => ghost.remove();
  }
}
function explain() {
  if (!n)
    return "Start from the initial position. Follow the moves to see how the plan develops.";
  return data[c].lines[l].notes?.[n - 1] || plans[c];
}
