const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function saveFile(name, obj) {
  downloadBlob(
    name,
    new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }),
  );
}
function downloadBlob(name, blob) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const details = (title, items) =>
  items.length
    ? "<details><summary>" +
      esc(title) +
      " · " +
      items.length +
      "</summary><ol>" +
      items.map((x) => "<li>" + esc(x) + "</li>").join("") +
      "</ol></details>"
    : "";
const cachedSources = new Map([["ruy-lopez", originalIndex]]);
function bookSource(b) {
  return (
    cachedSources.get(b.id) ||
    b.reference ||
    (b.revision === 1 ? read("source." + b.id, null) : null)
  );
}
function showAudit(b, source = bookSource(b)) {
  const d = get("audit"),
    a = audit(b, source),
    s = a.sourceCheck;
  const row = (name, v, text) =>
    "<section><h3>" +
    name +
    "<small>" +
    esc(v) +
    "</small></h3><p>" +
    esc(text) +
    "</p></section>";
  const done = a.positions - a.pending.length;
  d.innerHTML =
    '<div class="row cap"><label>COURSE REPORT</label><button id=closeAudit>✕</button></div><h2>' +
    esc(b.title) +
    "</h2>" +
    row(
      "Source comparison",
      s ? s.found + " / " + s.expected + " matched" : "No reference",
      s
        ? s.scope +
            " · Compared chapter names, full move order and printed pages. Only repertoire lines are compared. Matching an extracted draft shows consistent transfer, not independent validation of the PDF."
        : "Attach a Markdown, PDF or text reference below to compare this course.",
    ) +
    (s
      ? details(
          "Notation changes",
          s.normal.map((x) => "Page " + x.page + " · " + x.edits.join(", ")),
        ) +
        details("Missing from course", s.missing) +
        details("Outside reference", s.extra) +
        details(
          "Skipped source rows",
          s.issues.map(
            (x) => "Page " + x.page + " · " + x.raw + " · " + x.reason,
          ),
        )
      : "") +
    row(
      "Coverage",
      a.chapters + " chapters",
      a.lines +
        " lines and " +
        a.games +
        " game studies. " +
        (s?.chapterCount
          ? s.chapterCount + " chapters detected in contents. "
          : "") +
        "Index coverage excludes narrative examples and unrecognized text.",
    ) +
    row(
      "Move legality",
      a.plies + " legal half-moves",
      "Every line and game replayed from the initial position. Shared moves count in each line.",
    ) +
    row(
      "Stockfish 17.1 Lite",
      done + " / " + a.positions + " positions",
      a.checked +
        " of " +
        a.unique +
        " distinct moves compared at depth 12. Swings of 0.80 pawns or more suggest closer study. They do not establish a mistake.",
    ) +
    row(
      "Engine review",
      a.flags.length + " open · " + a.reviewed.length + " reviewed",
      "Reviewed moves retain their original scores. The second search compares positions before and after the move at depth 19. Positive scores favor White.",
    ) +
    details("Open engine flags", a.flags) +
    details(
      "Reviewed moves",
      a.reviewed.map(
        (r) =>
          r.flag.split(" · ").slice(0, 2).join(" · ") +
          " — " +
          r.kind +
          " (PDF page " +
          r.page +
          "). " +
          r.note +
          " Stockfish 17.1 Lite at depth 19, " +
          (r.best[0] / 100).toFixed(2) +
          " → " +
          (r.reply[0] / 100).toFixed(2) +
          ". Compare " +
          r.best[1].slice(0, 4).join(" ") +
          ". After the recorded move, " +
          r.reply[1].slice(0, 4).join(" ") +
          ".",
      ),
    ) +
    row(
      "Explanation checks",
      a.notes + " notes",
      a.claims.length +
        " alerts. Selected direct attack and piece claims are tested against the board. Strategic judgments, conditional lines and game attributions still need human review.",
    ) +
    details("Wording alerts", a.claims) +
    details("Mate threats checked", a.verifiedThreats) +
    '<div id=checkStatus role=status></div><div class="row controls">' +
    (a.pending.length ? "<button id=scanAll>Run Stockfish</button>" : "") +
    '<button id=comparePDF>Compare source</button><button id=reportFile>Save report</button></div><input id=reference type=file accept=".md,.markdown,.pdf,.txt" hidden>';
  if (!d.open) {
    d.showModal();
    d.scrollTop = 0;
  }
  d.onclose = () => cancelAudit?.();
  get("closeAudit").onclick = () => d.close();
  get("reportFile").onclick = () => saveFile(b.id + "-report.json", a);
  get("comparePDF").onclick = () => get("reference").click();
  const status = (t) => (get("checkStatus").textContent = t);
  get("reference").onchange = async () => {
    try {
      let f = get("reference").files[0];
      if (!f) return;
      let src = /\.(md|markdown)$/i.test(f.name)
        ? markdownSource(await f.text())
        : extract(
            /\.pdf$/i.test(f.name)
              ? await pdfPages(f, status)
              : [await f.text()],
          );
      ensure(src.rows.length, "No supported lines in this source.");
      if (!d.open) return;
      cachedSources.set(b.id, src);
      showAudit(b, src);
    } catch (e) {
      status(e.message);
    }
  };
  if (get("scanAll"))
    get("scanAll").onclick = async () => {
      let btn = get("scanAll");
      btn.textContent = "Stop";
      btn.onclick = () => cancelAudit?.();
      get("comparePDF").disabled = true;
      try {
        await scan(a.pending, (i, total) =>
          status(
            "Analyzing " +
              (i + 1) +
              " / " +
              total +
              " · Leave this report open.",
          ),
        );
        if (d.open) showAudit(b, source);
      } catch (e) {
        status(e.message);
      }
    };
}
function setupStudio(draw) {
  const box = get("studio"),
    form = get("builder"),
    status = (t) => (get("buildStatus").textContent = t);
  let b, source, selected;
  function reset() {
    b = null;
    get("preview").hidden = true;
    status("");
  }
  get("create").onclick = () => box.showModal();
  get("inputFile").onchange = () => {
    reset();
    let f = get("inputFile").files[0];
    if (f)
      get("courseTitle").value = f.name.replace(/\.[^.]+$/, "").slice(0, 90);
  };
  for (let id of ["courseTitle", "byline", "practiceSide", "pasted"])
    get(id).oninput = reset;
  form.onsubmit = async (e) => {
    e.preventDefault();
    reset();
    let f = get("inputFile").files[0],
      title = get("courseTitle").value.trim(),
      side = get("practiceSide").value;
    try {
      get("build").disabled = true;
      ensure(
        f || get("pasted").value.trim(),
        "Add a file or paste numbered moves.",
      );
      status("Reading source…");
      let raw = f
        ? /\.pdf$/i.test(f.name)
          ? null
          : await f.text()
        : get("pasted").value;
      if (f && /\.pgn$/i.test(f.name)) {
        source = pgnSource(raw, title, side);
      } else if (f && /\.(md|markdown)$/i.test(f.name))
        source = markdownSource(raw);
      else source = extract(raw === null ? await pdfPages(f, status) : [raw]);
      b = draft(
        source,
        title,
        get("byline").value.trim() || "Personal study",
        side,
      );
      const report = audit(b, source);
      status(
        source.scope +
          " · " +
          source.pages +
          " pages · " +
          b.chapters.length +
          " chapters · " +
          report.lines +
          " lines · " +
          report.plies +
          " legal half-moves",
      );
      get("skipped").innerHTML =
        details(
          "Source warnings",
          source.issues.map(
            (x) => "Page " + x.page + " · " + x.reason + " · " + x.raw,
          ),
        ) +
        details(
          "Notation changes",
          source.normal.map((x) => x.edits.join(", ")),
        );
      get("pickLine").replaceChildren();
      b.chapters.forEach((ch, i) =>
        ch.lines.forEach((line, j) =>
          get("pickLine").add(
            new Option(
              ch.name +
                " · " +
                (j + 1) +
                " · " +
                line.moves.slice(-3).join(" "),
              i + "-" + j,
            ),
          ),
        ),
      );
      get("pickLine").onchange = preview;
      preview();
      get("preview").hidden = false;
      get("preview").scrollIntoView({ block: "nearest" });
    } catch (err) {
      status(err.message);
    } finally {
      get("build").disabled = false;
    }
  };
  function preview() {
    let [i, j] = get("pickLine").value.split("-").map(Number),
      ch = b.chapters[i],
      line = ch.lines[j];
    selected = line;
    let r = source.rows.find(
      (x) => x.name === ch.name && x.moves.join() === line.moves.join(),
    );
    get("rawRow").textContent =
      "Source page " + r.sourcePage + " · " + (r.raw || r.moves.join(" "));
    get("editPlan").value = ch.plan;
    get("editPlan").oninput = (e) => (ch.plan = e.target.value);
    get("pickPly").replaceChildren(
      ...line.moves.map(
        (m, k) =>
          new Option(1 + Math.floor(k / 2) + (k % 2 ? "… " : ". ") + m, k),
      ),
    );
    get("pickPly").value = String(line.moves.length - 1);
    get("pickPly").onchange = () =>
      (get("editNote").value = line.notes[get("pickPly").value]);
    get("pickPly").onchange();
    get("editNote").oninput = (e) =>
      (selected.notes[get("pickPly").value] = e.target.value);
  }
  async function valid(fn) {
    try {
      validate(b);
      await fn();
    } catch (err) {
      status(err.message);
    }
  }
  get("auditDraft").onclick = () => valid(() => showAudit(b, source));
  get("exportDraft").onclick = () => valid(() => downloadBook(b, source));
  get("publish").onclick = () =>
    valid(async () => {
      uniqueBook(b);
      b.reference = portableReference(source);
      if (!(await installBook(b))) return;
      try {
        localStorage.setItem("source." + b.id, JSON.stringify(source));
      } catch {}
      cachedSources.set(b.id, source);

      get("search").value = "";
      draw();
      box.close();
      form.reset();
      reset();
      window.scrollTo(0, 0);
    });
}
