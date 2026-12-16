popup().onclose = () => {
  if (popup().open) return;
  worker?.terminate();
  worker = null;
  if (practice && opponent() && n < moves.length && !timer) go(n);
};
const marks = read(prefix + ".marks", []);
function syncBookmark() {
  let pos = { c, l, n, game: master ? games.indexOf(master) : null };
  const index = marks.findIndex(
    (x) => x.c === c && x.l === l && x.n === n && x.game === pos.game,
  );
  const button = $("mark");
  button.innerHTML = icon(BookMarked) + (index < 0 ? "Save" : "Saved");
  button.classList.toggle("chosen", index >= 0);
  button.title = index < 0 ? "Save this position" : "Remove saved position";
  button.onclick = () => {
    if (index === -1)
      marks.unshift({
        ...pos,
        label:
          (master ? "Game" : "Line " + (l + 1)) +
          " · " +
          (n ? labelMove(n) : "Starting position"),
      });
    else marks.splice(index, 1);
    try {
      localStorage.setItem(prefix + ".marks", JSON.stringify(marks));
    } catch {
      button.textContent = "Storage full";
      return;
    }
    syncBookmark();
  };
}
let launchOptions = {};
try {
  launchOptions = JSON.parse(sessionStorage.getItem("forked.launch") || "{}");
  sessionStorage.removeItem("forked.launch");
} catch {}
const lastStudy =
  launchOptions.c != null ? launchOptions : read(prefix + ".last", null);
if (lastStudy && data[lastStudy.c]?.lines[lastStudy.l]) {
  c = lastStudy.c;
  l = lastStudy.l;
  n = lastStudy.n;
}
if (launchOptions.game != null && games[launchOptions.game]) {
  master = games[launchOptions.game];
  c = master.c;
  l = master.l;
  n = launchOptions.n ?? master.start;
}
if (launchOptions.practice) {
  practice = true;
  n = launchOptions.at ?? initial;
}
go(n);
reveal();
