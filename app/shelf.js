const uploads = [];
let librarySnapshot = null;
try {
  librarySnapshot = localStorage.getItem(libraryKey);
} catch {}
function registerUploads(books) {
  uploads.push(...books);
  uploads.forEach((book, index) => {
    if (!isLayoutBook(book)) upgradeBook(book, index + 1);
  });
  catalog.push(...uploads);
}
window.addEventListener("storage", (event) => {
  if ([libraryKey, libraryChangeKey].includes(event.key)) location.reload();
});
function lessonRoute(hash) {
  const match = /^#\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(hash);
  return match && { book: match[1], lesson: match[2] };
}
const linkedLesson = lessonRoute(location.hash);
let active;
let changeLesson;
window.onhashchange = () => {
  const route = lessonRoute(location.hash);
  if (changeLesson && route?.book === active.id) changeLesson(route.lesson);
  else if (
    changeLesson &&
    active.id !== "ruy-lopez" &&
    location.hash === "#" + active.id
  )
    changeLesson();
  else location.reload();
};
function openBook(id) {
  location.hash = id;
}
function downloadBook(b, source = bookSource(b)) {
  saveFile(b.id + ".json", packageBook(b, source));
}
const normalizeTitle = (t) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "");
function uniqueBook(b) {
  ensure(
    !catalog.some(
      (other) =>
        other.id === b.id ||
        normalizeTitle(other.title) === normalizeTitle(b.title),
    ),
    "This book already has a course. Open it from Library.",
  );
}
function shelf() {
  document.body.className = "home";
  get("shelf").hidden = false;
  const grid = get("grid"),
    menu = get("toolsMenu");
  let book =
      catalog.find(
        (x) => !isLayoutBook(x) && x.id === read("forked.selected", ""),
      ) || catalog[0],
    tab = "chapters";
  function select(b) {
    if (isLayoutBook(b)) {
      if (linkedLesson?.book === b.id)
        location.hash = "#/" + b.id + "/" + linkedLesson.lesson;
      else openBook(b.id);
      return;
    }
    book = b;
    try {
      localStorage.setItem("forked.selected", JSON.stringify(b.id));
    } catch {}
    tab = "chapters";
    get("search").value = "";
    menu.close();
    draw();
    if (location.hash) location.hash = "";
  }
  function enter(params = {}, target = book) {
    try {
      localStorage.setItem("forked.selected", JSON.stringify(target.id));
    } catch {}
    try {
      sessionStorage.setItem("forked.launch", JSON.stringify(params));
    } catch {}
    openBook(target.id);
  }
  function draw() {
    showExercises(book);
    const readLessons = get("readLessons");
    readLessons.hidden = book.id !== "ruy-lopez";
    readLessons.href = "#/" + book.id + "/lessons";
    const lines = book.chapters.flatMap((x) => x.lines),
      prefix = packKey(book.id),
      done = read(prefix + ".done", {}),
      last = read(prefix + ".last", null);
    const marks = read(prefix + ".marks", []);
    const jacket = document.querySelector(".jacket");
    jacket.querySelector("b").textContent = book.title;
    jacket.querySelector("em").textContent = book.author;
    get("bookInfo").querySelector("p").textContent = book.introduction;
    get("bookInfo").querySelector("summary").textContent =
      "About this course · Revision " + book.revision;
    get("titleHome").textContent = book.title;
    get("authorHome").textContent = book.author;
    get("kicker").textContent = book.side.toUpperCase() + " REPERTOIRE";
    const count = (n, word) => n + " " + word + (n === 1 ? "" : "s");
    get("numbers").textContent = [
      count(book.chapters.length, "chapter"),
      count(lines.length, "line"),
      count(book.games?.length || 0, "game"),
    ].join("   ·   ");
    get("completion").max = lines.length;
    get("completion").value = Object.keys(done).length;
    get("countDone").textContent =
      Object.keys(done).length + " / " + lines.length + " lines";
    const primary = document.querySelector(".enter");
    primary.textContent = (last ? "Continue study" : "Start studying") + "  →";
    primary.onclick =
      jacket.onclick =
      get("positionCard").onclick =
        () => enter();
    previewPosition(book, last);
    jacket.className = "jacket tone" + book.cover.tone;
    jacket.querySelector("span").textContent = coverLabel(book);
    if (get("completion").value === lines.length)
      get("countDone").textContent += " · Complete";
    get("drill").onclick = () => enter({ practice: true });
    get("checks").onclick = () => showAudit(book);
    get("export").onclick = () => downloadBook(book);
    get("pgn").onclick = () => {
      let games = book.chapters.flatMap((ch) =>
        ch.lines.map((line, i) => {
          let g = new Chess();
          g.header(
            "Event",
            ch.name.replaceAll('"', "'") + " · Line " + (i + 1),
            "Result",
            "*",
          );
          line.moves.forEach((m, j) => {
            g.move(m);
            if (line.notes?.[j]) g.setComment(line.notes[j]);
          });
          return g.pgn();
        }),
      );
      let a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([games.join("\n\n")], { type: "application/x-chess-pgn" }),
      );
      a.download = book.id + ".pgn";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    get("matches").hidden = !book.games?.length;
    get("saved").textContent =
      "Saved positions" + (marks.length ? " (" + marks.length + ")" : "");
    for (let t of ["chapters", "matches", "saved"]) {
      get(t).className = t === tab ? "current" : "";
      get(t).onclick = () => {
        tab = t;
        get("search").value = "";
        draw();
      };
    }
    get("search").placeholder =
      "Search " +
      { chapters: "chapters", matches: "games", saved: "positions" }[tab];
    grid.replaceChildren();
    function preview(ch) {
      const seq = ch.lines[0].moves;
      let pivot = book.start;
      while (
        pivot < seq.length - 1 &&
        book.chapters.some(
          (x) =>
            x !== ch &&
            x.lines.some((y) =>
              seq.slice(0, pivot + 1).every((m, j) => y.moves[j] === m),
            ),
        )
      )
        pivot++;
      return seq
        .slice(pivot, pivot + 5)
        .map(
          (m, j) =>
            ((j + pivot) % 2
              ? j
                ? ""
                : 1 + Math.floor(pivot / 2) + "…"
              : 1 + (j + pivot) / 2 + ".") + m,
        )
        .join("  ");
    }
    let entries =
      tab === "chapters"
        ? book.chapters
        : tab === "matches"
          ? book.games
          : marks;
    entries.forEach((entry, i) => {
      let ch = tab === "chapters" ? entry : book.chapters[entry.c],
        title = entry.who || ch.name;
      if (tab === "saved" && entry.game != null)
        title = book.games[entry.game].who;
      let text = entry.event || entry.label || preview(ch);
      if (
        !(title + " " + text)
          .toLowerCase()
          .includes(get("search").value.toLowerCase())
      )
        return;
      let row = document.createElement("button");
      row.className = "unit";
      let tally = ch.lines.filter((_, j) => done[i + "-" + j]).length;
      row.innerHTML =
        "<span>" +
        String(i + 1).padStart(2, "0") +
        "</span><b>" +
        esc(title) +
        "</b><small>" +
        esc(text) +
        "</small><span>" +
        (tab === "chapters"
          ? (tally ? tally + " / " : "") + count(ch.lines.length, "line")
          : "Open") +
        "</span><span>›</span>";
      row.onclick = () =>
        enter(
          tab === "chapters"
            ? { c: i, l: 0, n: book.start }
            : tab === "matches"
              ? { game: i }
              : entry,
        );
      grid.append(row);
    });
    if (!grid.childElementCount)
      grid.textContent =
        tab === "saved" && !marks.length
          ? "Use Save on the study board to collect positions here."
          : "No results. Try a different search.";
  }
  setupStudio(() => select(catalog.at(-1)));
  setupLayoutStudio(select);
  get("openBookEditor").onclick = () => {
    menu.close();
    showBookEditor();
  };
  draw();
  setupHome(select, enter, book);
  get("search").oninput = draw;
  get("importLibrary").onclick = () => get("importer").showModal();
  get("toolmenu").onclick = () => {
    const switcher = get("switcher");
    switcher.replaceChildren();
    if (catalog.length > 1) {
      const label = document.createElement("label");
      label.textContent = "Switch book";
      const picker = document.createElement("select");
      picker.add(new Option("Choose a book", ""));
      for (const other of catalog)
        if (other !== book) picker.add(new Option(other.title, other.id));
      picker.onchange = () => {
        const target = catalog.find((item) => item.id === picker.value);
        if (target) {
          menu.close();
          select(target);
        }
      };
      label.append(picker);
      switcher.append(label);
    }
    menu.showModal();
  };
  get("about").onclick = () => get("credits").showModal();
  get("add").onclick = () => {
    menu.close();
    get("importer").showModal();
  };
  get("create").onclick = () => {
    menu.close();
    get("studio").showModal();
  };
  get("upload").onchange = () => {
    get("sidepick").hidden = !get("upload")
      .files[0]?.name.toLowerCase()
      .endsWith(".pgn");
    get("error").textContent = "";
  };
  get("importForm").onsubmit = async (e) => {
    e.preventDefault();
    const submit = e.currentTarget.querySelector(".cta");
    if (submit.disabled) return;
    submit.disabled = true;
    const f = get("upload").files[0];
    try {
      ensure(
        f && f.size < 3000000,
        "Choose a .forked, JSON or PGN file under 3 MB.",
      );
      const archive = /[.]forked$/i.test(f.name);
      const raw = archive ? null : await f.text();
      const b = archive
        ? decodeBookArchive(new Uint8Array(await f.arrayBuffer()))
        : validate(
            /\.pgn$/i.test(f.name)
              ? draft(
                  pgnSource(raw, f.name.slice(0, -4), get("side").value),
                  f.name.slice(0, -4),
                  "PGN study",
                  get("side").value,
                )
              : JSON.parse(raw),
          );
      // The attached report is historical. Use local evidence for all live checks.
      delete b.verification;
      if (!(await installBook(b))) return;
      get("search").value = "";
      select(b);
      get("importer").close();
      window.scrollTo(0, 0);
    } catch (err) {
      get("error").textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  };
}
function initializeShelf() {
  active = linkedLesson
    ? layoutEdition(catalog.find((book) => book.id === linkedLesson.book))
    : catalog.find((book) => book.id === location.hash.slice(1));
  if (!active) {
    if (linkedLesson) history.replaceState(null, "", "#/library");
    shelf();
    if (linkedLesson) {
      const message = document.createElement("p");
      message.setAttribute("role", "status");
      message.textContent = "Import the linked book to open this lesson.";
      get("bookList").before(message);
    }
  } else if (isLayoutBook(active)) {
    changeLesson = showLayoutBook(active, linkedLesson?.lesson);
  } else {
    get("reader").hidden = false;
    get("back").onclick = () => {
      location.hash = "";
    };
    document.title = active.title + " · Forked";
    get("booktitle").textContent = active.title;
    get("author").textContent = active.author + " · Play as " + active.side;
  }
}
const libraryReady = (async () => {
  if (librarySnapshot === libraryDatabaseMarker) {
    const loading = document.createElement("p");
    loading.textContent = "Loading your library…";
    loading.setAttribute("role", "status");
    document.body.prepend(loading);
    try {
      registerUploads(await readLibraryDatabase());
    } catch (error) {
      loading.textContent = error.message;
      return;
    }
    loading.remove();
  } else registerUploads(read(libraryKey, []));
  initializeShelf();
})();
