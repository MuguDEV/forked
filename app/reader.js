const $ = (id) => document.getElementById(id),
  icon = (x) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    x
      .map(
        ([t, a]) =>
          "<" +
          t +
          " " +
          Object.entries(a)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>";
const { chapters: data, games = [], side, start: initial } = active;
const prefix = packKey(active.id);
const plans = data.map((ch) => ch.plan),
  essays = data.map(({ lesson: v }) => [
    v.title,
    v.idea,
    v.example,
    v.question,
    v.answer,
  ]);
const pieces = Object.fromEntries(
  [..."PNBRQK"].flatMap((t) =>
    ["w", "b"].map((color) => [
      color + t,
      "assets/pieces/" + color + t + ".svg",
    ]),
  ),
);
const opponent = () => n % 2 !== Number(side === "black");
let played = [];
let c = 0,
  l = 0,
  n = initial,
  practice = false,
  flip = side === "black",
  timer,
  sel = "",
  msg = "",
  done = {},
  game,
  moves,
  drag;
try {
  done = JSON.parse(localStorage[prefix + ".done"] || "{}");
} catch {}
const key = () => c + "-" + l,
  stop = () => {
    clearTimeout(timer);
    timer = null;
  };
function go(i, auto = false, instant = false) {
  hintUsed = hintVisible = false;
  let prev = captureFrame();
  stop();
  sel = msg = attempt = "";
  moves = master?.moves || data[c].lines[l].moves;
  n = Math.max(0, Math.min(i, moves.length));
  if (n === moves.length && practice) {
    graduate();
    done[key()] = true;
    try {
      localStorage[prefix + ".done"] = JSON.stringify(done);
    } catch {}
  }
  if (n < moves.length && (auto || (practice && opponent())))
    timer = setTimeout(
      () => go(n + 1, auto),
      practice ? Math.max(440, 580 / speed) : 1350 / speed,
    );
  render();
  animate(prev, false, instant);
  if (!practice && !master)
    try {
      localStorage.setItem(prefix + ".last", JSON.stringify({ c, l, n }));
    } catch {}
}
function start() {
  master = null;
  topic = false;
  miss = false;
  go(initial);
  if (innerWidth <= 1120) window.scrollTo(0, 0);
}
function controls(id, items) {
  $(id).replaceChildren(
    ...items.map(([x, t, f, cls = "", show = false]) => {
      let b = document.createElement("button");
      b.innerHTML = icon(x) + (show ? t : "");
      b.title = t;
      b.className = cls;
      b.onclick = f;
      return b;
    }),
  );
}

$("chap").innerHTML =
  icon(Layers) + "Chapters<small>" + data.length + "</small>";
$("help").innerHTML = icon(CircleHelp);
$("help").onclick = () => {
  stop();
  render();
  document.querySelector("#reader dialog:not(#drawer)").showModal();
};
$("open").innerHTML = icon(List) + "Chapters";
$("open").onclick = () => {
  stop();
  render();
  $("drawer").showModal();
  reveal();
};
$("chap").insertAdjacentHTML(
  "beforeend",
  '<button aria-label="Close">✕</button>',
);
$("chap").lastChild.onclick = () => $("drawer").close();
$("drawer").onclose = () => {
  if (practice && opponent() && n < moves.length && !timer) go(n);
};
$("chooser").onclose = $("drawer").onclose;
document.querySelector("#reader dialog:not(#drawer)").onclose =
  $("drawer").onclose;

function render() {
  let ch = data[c],
    end = n === moves.length,
    total = Object.keys(done).length;
  controls("nav", [
    [
      BookOpen,
      "Study",
      () => {
        practice = false;
        start();
      },
      practice || master ? "" : "active",
      true,
    ],
    [
      Target,
      "Practice",
      () => {
        practice = true;
        start();
      },
      practice ? "active" : "",
      true,
    ],
    [Network, "Tree", tree, "", true],
    ...(games.length
      ? [[Trophy, "Games", library, master ? "active" : "", true]]
      : []),
    [
      CalendarDays,
      "Review" + (due().some((x) => x[1].due <= Date.now()) ? " •" : ""),
      review,
      "",
      true,
    ],
    [NotebookPen, "Journal", journal, "", true],
  ]);
  $("progress").innerHTML =
    "<div>Practice progress <small>" +
    total +
    " / " +
    all.length +
    ' lines</small></div><progress max="' +
    all.length +
    '" value=' +
    total +
    "></progress>";
  $("list").innerHTML = data
    .map(
      (x, i) =>
        '<button class="' +
        (i === c ? "chosen" : "") +
        '"><span>' +
        String(i + 1).padStart(2, "0") +
        "</span>" +
        x.name +
        icon(
          x.lines.every((_, j) => done[i + "-" + j])
            ? CheckCircle
            : i === c
              ? ChevronRight
              : Circle,
        ) +
        "</button>",
    )
    .join("");
  [...$("list").children].forEach(
    (b, i) =>
      (b.onclick = () => {
        $("drawer").close();
        c = i;
        l = 0;
        start();
      }),
  );
  $("head").innerHTML =
    "<div class=row><label>CHAPTER " +
    String(c + 1).padStart(2, "0") +
    "</label><small>" +
    (ch.lines[l].page ? "p. " + ch.lines[l].page : side) +
    "</small></div><h2>" +
    ch.name +
    "</h2><div class=row><button id=line>" +
    icon(GitFork) +
    "Line " +
    (l + 1) +
    " of " +
    ch.lines.length +
    icon(ChevronDown) +
    '</button><button id=shuffle title="Random line">' +
    icon(Shuffle) +
    "</button></div>";
  extras();
  if (master) masterHead();
  if (!game) game = new Chess();
  let shared = 0;
  while (
    shared < n &&
    shared < played.length &&
    played[shared].san === moves[shared]
  )
    shared++;
  while (played.length > shared) {
    game.undo();
    played.pop();
  }
  for (let i = shared; i < n; i++) played.push(game.move(moves[i]));

  board();
  controls(
    "bar",
    practice
      ? [
          [ArrowDownUp, "Flip board", invert],
          [RotateCcw, "Restart practice", start, "", true],
        ]
      : [
          [ArrowDownUp, "Flip board", invert],
          [ChevronsLeft, "Start", () => go(0)],
          [ChevronLeft, "Previous move", () => go(n - 1)],
          [
            timer ? Pause : Play,
            timer ? "Pause" : "Autoplay",
            () => go(end ? 0 : n, !timer),
            "play",
          ],
          [ChevronRight, "Next move", () => go(n + 1)],
          [ChevronsRight, "End", () => go(moves.length)],
          [
            RotateCcw,
            "Reset position",
            () => (master ? go(master.start) : start()),
          ],
        ],
  );
  note();
  syncBookmark();
  updateNotation();
}
function invert() {
  let previous = captureFrame();
  flip = !flip;
  board();
  animate(previous, true);
}
function note() {
  let end = n === moves.length,
    m = moves[n - 1],
    title = end
      ? "Line complete"
      : practice
        ? opponent()
          ? "Opponent to move"
          : "Your move · " + (side === "white" ? "White" : "Black")
        : n
          ? Math.ceil(n / 2) + (n % 2 ? ". " : "... ") + m
          : "Starting position";
  let tip = master ? gameTip() : explain();
  if (!practice && n) title = Math.ceil(n / 2) + (n % 2 ? ". " : "… ") + m;
  $("note").innerHTML =
    "<div class=row><b class=row>" +
    icon(practice && end ? CheckCircle : Lightbulb) +
    title +
    "</b>" +
    (!practice
      ? "<button id=topic>" + icon(GraduationCap) + "Lesson" + "</button>"
      : "") +
    "</div><p>" +
    (msg ||
      (practice
        ? end
          ? plans[c]
          : opponent()
            ? "Watch the reply."
            : "Find your move. Select a piece to see its legal squares."
        : tip)) +
    "</p><button class=cta>" +
    (end
      ? master
        ? "More games"
        : "Next line"
      : practice
        ? "Show hint"
        : "Next move") +
    icon(practice && !end ? Lightbulb : ArrowRight) +
    "</button>";
  if (practice && !end) $("note").lastChild.disabled = opponent();
  if ($("topic")) $("topic").onclick = deep;
  if (!practice || msg || end) {
    let b = document.createElement("button");
    b.innerHTML = icon(Cpu) + "Analyze";
    b.id = "analyze";
    b.onclick = () => analysis(attempt);
    $("note").firstChild.append(b);
  }
  if (practice && end)
    $("note").querySelector("p").innerHTML +=
      "<br><small>Next review · " +
      new Date(db.cards[key()].due).toLocaleString() +
      "</small>";
  $("note").lastChild.onclick = () => {
    if (end) {
      if (master) {
        library();
        return;
      }
      if (++l === data[c].lines.length) {
        l = 0;
        c = (c + 1) % data.length;
      }
      start();
      $("list").scrollTop = c * 45;
    } else if (practice) {
      if (opponent()) return;
      finishMotion();
      if (!hintUsed) record("Hint");
      hintUsed = hintVisible = true;
      let x = game.moves({ verbose: true }).find((x) => x.san === moves[n]);
      sel = x.from;
      msg = "Play " + x.san + " from " + x.from + " to " + x.to + ".";
      board();
      note();
    } else go(n + 1);
  };
}

// Scroll only this pane, after the note and toolbar have their final size.
let notationLine,
  notationPractice,
  notationGame,
  buttons = [];
function updateNotation() {
  const pane = $("moves");
  if (
    notationLine !== moves ||
    notationPractice !== practice ||
    notationGame !== master
  ) {
    pane.replaceChildren();
    buttons = [];
    notationLine = moves;
    notationPractice = practice;
    notationGame = master;
  }
  const limit = practice ? n : moves.length;
  while (buttons.length > limit) {
    let button = buttons.pop(),
      row = button.parentElement;
    button.remove();
    if (row.childElementCount === 1) row.remove();
  }
  for (let i = buttons.length; i < limit; i++) {
    if (i % 2 === 0) {
      const row = document.createElement("div"),
        num = document.createElement("span");
      num.textContent = 1 + i / 2 + ".";
      row.append(num);
      pane.append(row);
    }
    const button = document.createElement("button");
    button.textContent = moves[i];
    button.disabled = practice;
    button.onclick = () => go(i + 1);
    if (!practice && !master && options(i).size > 1) {
      const fork = document.createElement("span");
      fork.innerHTML = icon(GitFork);
      fork.title = "Switch variation";
      fork.onclick = (e) => {
        e.stopPropagation();
        choose(i);
      };
      button.append(fork);
    }
    pane.lastChild.append(button);
    buttons.push(button);
  }
  const old = pane.querySelector(".chosen"),
    current = buttons[n - 1];
  if (old !== current) {
    old?.classList.remove("chosen");
    old?.removeAttribute("aria-current");
    current?.classList.add("chosen");
    current?.setAttribute("aria-current", "step");
  }
  if (!current) {
    pane.scrollTop = 0;
    return;
  }
  const top = current.parentElement.offsetTop,
    bottom = top + current.parentElement.offsetHeight;
  if (top < pane.scrollTop) pane.scrollTop = top;
  else if (bottom > pane.scrollTop + pane.clientHeight)
    pane.scrollTop = bottom - pane.clientHeight;
}
new ResizeObserver(() => {
  if (notationLine) updateNotation();
}).observe($("moves"));
