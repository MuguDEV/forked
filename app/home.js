// The overview and Library share the same course data and local reader state.
function coverLabel(book, index = catalog.indexOf(book)) {
  return (
    (book.category || book.side).toUpperCase() +
    " / " +
    String(index + 1).padStart(2, "0")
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
  if (library) {
    const list = get("bookList"),
      query = get("findBook"),
      side = get("bySide"),
      progress = get("byProgress");
    const entries = catalog.map((book, index) => {
      const lessonState = isLayoutBook(book) ? layoutProgress(book) : null;
      const key = revisionKey(book);
      const total =
        lessonState?.total ??
        book.chapters.reduce((n, chapter) => n + chapter.lines.length, 0);
      const done =
        lessonState?.count ?? Object.keys(read(key + ".done", {})).length;
      const started =
        done ||
        lessonState?.last ||
        (!lessonState && read(key + ".last", null));
      return {
        book,
        index,
        search: normalizeTitle(book.title + " " + book.author),
        total,
        done,
        status: done === total ? "Completed" : started ? "In progress" : "New",
      };
    });
    const originalCover = document.querySelector(".feature .jacket");
    const more = get("moreBooks");
    let filtered = [],
      shown = 0;
    function showNextPage() {
      for (const item of filtered.slice(shown, shown + 24)) {
        const { book, index, status, done, total } = item;
        const card = document.createElement("section");
        const cover = originalCover.cloneNode(true);
        cover.className = "jacket tone" + book.cover.tone;
        cover.querySelector("span").textContent = coverLabel(book, index);
        cover.querySelector("b").textContent = book.title;
        cover.querySelector("em").textContent = book.author;
        cover.setAttribute("aria-label", "Open " + book.title);
        cover.onclick = () => select(book);
        const caption = document.createElement("p");
        caption.textContent =
          status +
          " · " +
          done +
          " / " +
          total +
          (isLayoutBook(book) ? " lessons" : " lines");
        card.append(cover, caption);
        if (book.id === "ruy-lopez") {
          const link = document.createElement("a");
          link.href = "#/ruy-lopez/lessons";
          link.className = "book-lesson-link";
          link.textContent = "Read lessons";
          card.append(link);
        }
        list.append(card);
      }
      shown += 24;
      more.hidden = shown >= filtered.length;
    }
    function filterBooks() {
      const q = normalizeTitle(query.value);
      filtered = entries.filter(
        (item) =>
          item.search.includes(q) &&
          (!side.value || side.value === item.book.side) &&
          (!progress.value || progress.value === item.status),
      );
      list.replaceChildren();
      shown = 0;
      const count = filtered.length;
      get("resultCount").textContent = count
        ? count + (count === 1 ? " book" : " books")
        : "No matching books. Try another title or clear the filters.";
      showNextPage();
    }
    for (const control of [query, side, progress])
      control.oninput = filterBooks;
    more.onclick = showNextPage;
    filterBooks();
  }
  function schedule() {
    const now = Date.now(),
      cards = [];
    for (const b of catalog) {
      const saved = read(revisionKey(b) + ".review", {});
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
