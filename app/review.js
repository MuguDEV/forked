let master = null,
  db = { cards: {}, log: [] },
  miss = false,
  attempt = "",
  worker,
  engineURL;
try {
  db = JSON.parse(localStorage[prefix + ".review"]) || db;
} catch {}
const save = () => {
  try {
    localStorage[prefix + ".review"] = JSON.stringify(db);
  } catch {}
};
const day = 86400000;
function record(m) {
  miss = true;
  attempt = m;
  let card = (db.cards[key()] = { level: 0, due: Date.now(), at: n });
  let old = db.log.find((e) => e.k === key() && e.at === n && e.m === m);
  db.log = db.log.filter((e) => e !== old);
  db.log.unshift({
    k: key(),
    at: n,
    m,
    time: Date.now(),
    count: (old?.count || 0) + 1,
  });
  save();
}
function graduate() {
  let k = key(),
    prev = db.cards[k];
  if (prev && !miss && prev.due > Date.now()) return;
  let level = miss ? 0 : Math.min((prev?.level || 0) + 1, 6);
  db.cards[k] = {
    level,
    due: Date.now() + (level ? [0, 1, 3, 7, 14, 30, 60][level] * day : 600000),
    at: miss ? prev?.at : initial,
  };
  save();
}
const due = () => Object.entries(db.cards).sort((a, b) => a[1].due - b[1].due);
const popup = () => $("panel");
function panel(title, body) {
  if (timer) {
    stop();
    render();
  }
  let d = popup();
  d.innerHTML =
    '<div class="paneltop row"><h2>' +
    title +
    '</h2><button aria-label="Close">✕</button></div><div id=content>' +
    body +
    "</div>";
  d.querySelector("button").onclick = () => d.close();
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function launch(k, at = initial) {
  let [i, j] = k.split("-").map(Number);
  popup().close();
  master = null;
  practice = true;
  miss = false;
  topic = false;
  c = i;
  l = j;
  go(at);
  reveal();
  window.scrollTo(0, 0);
}
function review() {
  let cards = due(),
    total = cards.filter((x) => x[1].due <= Date.now()).length;
  panel(
    "Spaced review",
    "<label>" +
      total +
      " DUE NOW · " +
      cards.length +
      " SCHEDULED</label><p>Finish a practice line to schedule it. Clean reviews return after 1, 3, 7, 14, 30 and 60 days. A hint or missed move brings the line back in 10 minutes. Early repeats keep their date.</p><button id=nextDue class=cta>" +
      (total
        ? "Review next due line"
        : cards.length === all.length
          ? "Review early"
          : "Practice a new line") +
      "</button><div id=cards></div>",
  );
  $("nextDue").onclick = () => {
    let a = all.find((x) => !db.cards[x.i + "-" + x.j]);
    if (total) launch(cards[0][0], cards[0][1].at);
    else launch(a ? a.i + "-" + a.j : cards[0][0]);
  };
  for (let [k, v] of cards) {
    let [i, j] = k.split("-").map(Number),
      b = document.createElement("button");
    b.className = "entry";
    b.innerHTML =
      "<div>" +
      data[i].name +
      " · Line " +
      (j + 1) +
      "<br><small>" +
      (v.level ? "Stage " + v.level : "Relearn") +
      "</small></div><small>" +
      (v.due <= Date.now() ? "Due now" : new Date(v.due).toLocaleString()) +
      "</small>";
    b.onclick = () => launch(k, v.at);
    $("cards").append(b);
  }
}
function journal() {
  panel(
    "Mistake journal",
    "<p>" +
      (db.log.length
        ? "Review where your move differed from the training line. A different move can still be sound."
        : "Moves you miss or ask for help with during Practice appear here. Retry the exact position or compare the moves with Stockfish.") +
      "</p><div id=journal></div>",
  );
  for (let e of db.log) {
    let [i, j] = e.k.split("-").map(Number),
      ms = data[i].lines[j].moves,
      b = document.createElement("div");
    b.className = "log";
    b.innerHTML =
      "<label>" +
      data[i].name +
      " · LINE " +
      (j + 1) +
      "</label><p>" +
      Math.floor(e.at / 2 + 1) +
      ". " +
      (e.m === "Hint" ? "Hint used" : "You played " + e.m) +
      " · Book move <b>" +
      ms[e.at] +
      "</b></p><small>" +
      new Date(e.time).toLocaleDateString() +
      " · " +
      e.count +
      "×</small><div class=row><button>Retry position</button><button>Analyze</button></div>";
    b.querySelector("button").onclick = () => launch(e.k, e.at);
    b.querySelectorAll("button")[1].onclick = () => {
      popup().close();
      master = null;
      c = i;
      l = j;
      practice = false;
      topic = false;
      go(e.at);
      reveal();
      analysis(e.m);
    };
    $("journal").append(b);
  }
}
