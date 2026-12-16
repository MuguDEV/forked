// The overview and Library share the same course data and local reader state.
function coverLabel(book) {
  return (
    (book.category || book.side).toUpperCase() +
    " / " +
    String(catalog.indexOf(book) + 1).padStart(2, "0")
  );
}
function previewPosition(book, last) {
  const saved = last && book.chapters[last.c]?.lines[last.l];
  const { c, l, n } = saved ? last : { c: 0, l: 0, n: book.start };
  const chapter = book.chapters[c],
    line = chapter.lines[l];
  const game = new Chess();
  for (const move of line.moves.slice(0, n)) game.move(move);
  const squares = game.board().flat();
  if (book.side === "black") squares.reverse();
  get("miniBoard").replaceChildren(
    ...squares.map((piece, i) => {
      const square = document.createElement("span");
      if ((i + Math.floor(i / 8)) % 2) square.className = "dark";
      if (piece)
        square.style.backgroundImage =
          "url(assets/pieces/" +
          piece.color +
          piece.type.toUpperCase() +
          ".svg)";
      return square;
    }),
  );
  get("positionHeading").textContent = saved
    ? "Last position"
    : "First position";
  get("whereStudy").textContent = chapter.name;
  get("whereLine").textContent =
    "Ch. " +
    (c + 1) +
    " · Line " +
    (l + 1) +
    " · " +
    (n ? Math.ceil(n / 2) + (n % 2 ? "." : "…") + line.moves[n - 1] : "Start");
}
function setupHome(select, enter, current) {
  const route = location.hash,
    library = route === "#/library",
    train = route === "#/train",
    repertoire = route === "#/repertoire";
  get("repertoire").hidden = !repertoire;
  if (repertoire) setupRepertoire(enter);
  const theme = get("theme");
  function themeLabel() {
    const dark = document.documentElement.dataset.theme === "dark";
    theme.textContent = dark ? "☀" : "☾";
    theme.title = "Switch to " + (dark ? "light" : "dark") + " theme";
    theme.setAttribute("aria-label", theme.title);
  }
  themeLabel();
  theme.onclick = () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("forked.theme", root.dataset.theme);
    } catch {}
    themeLabel();
  };
  get("overview").hidden = library || train || repertoire;
  get("collection").hidden = !library;
  get("training").hidden = !train;
  const links = get("destinations").querySelectorAll("a");
  const page = links[library ? 1 : train ? 2 : repertoire ? 3 : 0];
  page.setAttribute("aria-current", "page");
  document.title = page.textContent + " · Forked";
  function listBooks() {
    const q = normalizeTitle(get("findBook").value);
    const list = get("bookList");
    list.replaceChildren();
    for (const b of catalog) {
      const progress = isLayoutBook(b) ? layoutProgress(b) : null;
      const key = packKey(b.id),
        total =
          progress?.total ?? b.chapters.reduce((n, c) => n + c.lines.length, 0);
      const done =
        progress?.count ?? Object.keys(read(key + ".done", {})).length;
      const status =
        done === total
          ? "Completed"
          : done || progress?.last || read(key + ".last", null)
            ? "In progress"
            : "New";
      if (
        !normalizeTitle(b.title + " " + b.author).includes(q) ||
        (get("bySide").value && get("bySide").value !== b.side) ||
        (get("byProgress").value && get("byProgress").value !== status)
      )
        continue;
      const item = document.createElement("section");
      const cover = document.querySelector(".feature .jacket").cloneNode(true);
      cover.className = "jacket tone" + b.cover.tone;
      cover.querySelector("span").textContent = coverLabel(b);
      cover.querySelector("b").textContent = b.title;
      cover.querySelector("em").textContent = b.author;
      cover.setAttribute("aria-label", "Open " + b.title);
      cover.onclick = () => select(b);
      const caption = document.createElement("p");
      caption.textContent =
        status +
        " · " +
        done +
        " / " +
        total +
        (progress ? " lessons" : " lines");
      item.append(cover, caption);
      list.append(item);
    }
    const count = list.childElementCount;
    get("resultCount").textContent = count
      ? count + (count === 1 ? " book" : " books")
      : "No matching books. Try another title or clear the filters.";
  }
  if (library) {
    for (const id of ["findBook", "bySide", "byProgress"])
      get(id).oninput = listBooks;
    listBooks();
  }
  function schedule() {
    const now = Date.now(),
      cards = [];
    for (const b of catalog) {
      const saved = read(packKey(b.id) + ".review", {});
      for (const [key, card] of Object.entries(saved.cards || {})) {
        const [c, l] = key.split("-").map(Number);
        if (b.chapters[c]?.lines[l]) cards.push({ b, c, l, ...card });
      }
    }
    cards.sort((a, b) => a.due - b.due);
    const due = cards.filter((card) => card.due <= now);
    links[2].textContent = "Train" + (due.length ? " · " + due.length : "");
    const label =
      due.length + (due.length === 1 ? " line" : " lines") + " due now";
    const banner = get("dueNow");
    banner.hidden = !due.length;
    banner.textContent = label + " · Review next →";
    function practice({ b, c, l, at }) {
      enter({ practice: true, c, l, at }, b);
    }
    banner.onclick = () => practice(due[0]);
    if (!train) return;
    const list = get("sessions");
    list.replaceChildren();
    get("trainIntro").textContent = cards.length
      ? label + " · " + cards.length + " scheduled"
      : "Finish a practice line to schedule your first review.";
    function row(title, subtitle, action) {
      const button = document.createElement("button");
      button.innerHTML =
        "<b>" + esc(title) + "</b><span>" + esc(subtitle) + "</span> →";
      button.onclick = action;
      list.append(button);
    }
    const b = current,
      done = read(packKey(b.id) + ".done", {});
    const fresh = b.chapters
      .flatMap((ch, c) => ch.lines.map((_, l) => ({ b, c, l })))
      .find(
        (x) =>
          !done[x.c + "-" + x.l] &&
          !cards.some((y) => y.b === b && y.c === x.c && y.l === x.l),
      );
    if (fresh)
      row(
        "Practice a new line",
        b.title + " · " + b.chapters[fresh.c].name + " · Line " + (fresh.l + 1),
        () => practice(fresh),
      );
    if (!fresh && !cards.length)
      row("Practice again", b.title, () => enter({ practice: true }));
    for (const x of cards)
      row(
        x.b.chapters[x.c].name + " · Line " + (x.l + 1),
        x.b.title +
          " · " +
          (x.due <= now
            ? "Due now"
            : "Review early · Due " + new Date(x.due).toLocaleString()),
        () => practice(x),
      );
  }
  schedule();
  if (train) setupDaily(enter, schedule, current);
  window.addEventListener("focus", schedule);
  window.addEventListener("storage", schedule);
}
