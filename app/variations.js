const all = data.flatMap((ch, i) =>
  ch.lines.map(({ moves }, j) => ({ i, j, moves })),
);
let topic = false,
  dragged = false;
function matches(k) {
  return all.filter(
    (a) =>
      a.moves.length > k && moves.slice(0, k).every((m, t) => a.moves[t] === m),
  );
}
function options(k) {
  let unique = new Map();
  for (let a of matches(k))
    if (!unique.has(a.moves[k]) || (a.i === c && a.j === l))
      unique.set(a.moves[k], a);
  return unique;
}
function switchTo(a, k) {
  master = null;
  miss = false;
  let same = 0;
  while (same < Math.min(n, a.moves.length) && moves[same] === a.moves[same])
    same++;
  c = a.i;
  l = a.j;
  topic = false;
  go(practice ? initial : (k ?? same));
  reveal();
}
function reveal() {
  let b = $("list").querySelector(".chosen");
  if (
    b &&
    (b.offsetTop < $("list").scrollTop ||
      b.offsetTop + b.offsetHeight >
        $("list").scrollTop + $("list").clientHeight)
  )
    $("list").scrollTop = b.offsetTop - 50;
}
function choose(k) {
  stop();
  render();
  const d = $("chooser");
  d.innerHTML =
    "<div class=row><h2>" +
    (k == null ? "All variations" : "Choose a continuation") +
    '</h2><button aria-label="Close">✕</button></div><div id=choices></div>';
  d.querySelector("button").onclick = () => d.close();
  let items = k == null ? all : [...options(k).values()];
  for (let a of items) {
    let b = document.createElement("button"),
      m = a.moves;
    b.className = a.i === c && a.j === l ? "chosen" : "";
    let num = k == null ? "Line " + (a.j + 1) : m[k];
    b.innerHTML =
      "<b>" +
      num +
      "</b><div>" +
      data[a.i].name +
      "<br><small>" +
      (practice
        ? "Practice as " + side
        : m
            .slice(
              k ?? Math.max(0, m.length - 6),
              k == null ? undefined : k + 5,
            )
            .join(" ")) +
      "</small></div>";
    b.onclick = () => {
      d.close();
      switchTo(a, k == null ? undefined : k + 1);
    };
    $("choices").append(b);
  }
  d.showModal();
  if (k == null)
    d.querySelector(".chosen")?.scrollIntoView({ block: "center" });
}
function arrow() {
  if (timer) {
    stop();
    render();
  }
  finishMotion();
  hintVisible = !hintVisible;
  drawHint();
}
function drawHint() {
  $("board").querySelector("svg")?.remove();
  $("hint")?.setAttribute("aria-pressed", String(hintVisible));
  if (!hintVisible) return;
  let m = game.moves({ verbose: true }).find((x) => x.san === moves[n]);
  if (!m) return;
  let xy = (s) =>
    [s.charCodeAt(0) - 96.5, 8.5 - Number(s[1])].map((x) => (flip ? 8 - x : x));
  let [x, y] = xy(m.from),
    [a, b] = xy(m.to);
  $("board").insertAdjacentHTML(
    "beforeend",
    '<svg viewBox="0 0 8 8"><g opacity=".85" transform="translate(' +
      a +
      " " +
      b +
      ") rotate(" +
      (Math.atan2(b - y, a - x) * 180) / Math.PI +
      ')"><path stroke="#088458" stroke-width=".14" stroke-linecap="round" d="M-' +
      Math.hypot(b - y, a - x) +
      ' 0 H-.33"/><path fill="#088458" stroke="none" d="M0 0 L-.42 -.26 V.26Z"/></g></svg>',
  );
}
function extras() {
  $("line").onclick = () => choose();
  $("shuffle").onclick = () =>
    switchTo(all[Math.floor(Math.random() * all.length)], initial);
  $("forks").innerHTML = "";
  if (!practice && !master) {
    let k = n;
    while (k >= 0 && options(k).size < 2) k--;
    if (k >= 0) {
      let row = $("forks");
      row.innerHTML =
        "<button id=fork>" +
        icon(GitFork) +
        (k === n
          ? "Continuations"
          : "Branch at " + (Math.floor(k / 2) + 1) + (k % 2 ? "…" : ".")) +
        "</button><div></div>";
      $("fork").onclick = () => choose(k);
      for (let [m, a] of options(k)) {
        let b = document.createElement("button");
        b.textContent = m;
        b.title = data[a.i].name;
        if (m === moves[k]) b.className = "chosen";
        b.onclick = () => switchTo(a, k + 1);
        row.lastChild.append(b);
      }
    }
  }
  if ($("forks").querySelector(".chosen"))
    $("forks").querySelector("div").scrollLeft = Math.max(
      0,
      $("forks").querySelector(".chosen").offsetLeft -
        $("forks").clientWidth +
        100,
    );
  if (!practice && !master && n < moves.length) {
    let h = document.createElement("button");
    h.id = "hint";
    h.title = "Show next move on board";
    h.innerHTML = icon(Target);
    h.onclick = arrow;
    $("forks").append(h);
  }
  $("sound").innerHTML = icon(sound ? Volume2 : VolumeX);
  $("sound").title = sound ? "Mute moves" : "Enable move sounds";
  $("sound").onclick = () => {
    sound = !sound;
    try {
      localStorage.setItem("forked.audio", JSON.stringify(sound));
    } catch {}
    if (sound) {
      unlock();
      tick();
    }
    extras();
    if (master) masterHead();
  };
}
