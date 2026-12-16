const layoutReviewSessions = new WeakMap();

function showLayoutVerification(
  book,
  initialReference = null,
  onLesson = null,
) {
  const dialog = get("layoutVerification");
  dialog.replaceChildren();
  const top = bookElement("div", undefined, dialog, "row cap");
  const heading = bookElement("h2", "Book verification", top);
  heading.id = "layoutVerificationTitle";
  bookButton("Close", top, () => dialog.close());
  const actions = bookElement("div", undefined, dialog, "row controls");
  const compare = bookElement("label", "Compare source Markdown", dialog);
  const file = bookElement("input", undefined, compare);
  file.type = "file";
  file.accept = ".md,.markdown,.txt";
  const status = bookElement("p", "", dialog);
  status.setAttribute("role", "status");
  const summary = bookElement("div", undefined, dialog);
  const findings = bookElement("div", undefined, dialog);
  if (!layoutReviewSessions.has(book)) {
    layoutReviewSessions.set(book, {
      reference: initialReference,
      referenceMode: initialReference ? "draft-extraction" : null,
      reviewed: new Set(),
    });
  }
  const session = layoutReviewSessions.get(book);
  let report, controller;
  const { reviewed } = session;
  const exportButton = bookButton("Save report", actions, () =>
    saveFile(book.id + "-verification.json", report),
  );
  const engine = bookButton("Run Stockfish", actions, async () => {
    if (controller) {
      controller.abort();
      return;
    }
    controller = new AbortController();
    engine.textContent = "Stop engine";
    file.disabled = true;
    exportButton.disabled = true;
    try {
      await scan(
        report.engine.pending.slice(0, 24),
        (index, total) => {
          status.textContent =
            "Analyzing position " +
            (index + 1) +
            " of " +
            total +
            " at depth 12.";
        },
        controller.signal,
      );
      if (dialog.open && dialog.contains(summary)) {
        status.textContent = "Engine results updated.";
        draw();
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      controller = null;
      file.disabled = exportButton.disabled = false;
      engine.textContent = "Run Stockfish";
    }
  });
  dialog.oncancel = (event) => {
    if (controller) {
      event.preventDefault();
      controller.abort();
    }
  };
  top.querySelector("button").onclick = () => {
    if (controller) controller.abort();
    dialog.close();
  };
  file.onchange = async () => {
    const input = file.files[0];
    if (!input) return;
    try {
      ensure(
        input.size <= 2_000_000,
        "Choose a Markdown file no larger than 2 MB.",
      );
      session.reference = layoutDraftSource(await input.text());
      session.referenceMode = "provided-reference";
      draw();
      status.textContent = "Compared " + input.name + ".";
    } catch (error) {
      status.textContent = error.message;
    }
  };
  function draw() {
    report = layoutVerification(book, session.reference, results);
    report.referenceMode = session.referenceMode;
    summary.replaceChildren();
    findings.replaceChildren();
    const { coverage, source } = report;
    bookElement("p", book.title + " · Revision " + book.revision, summary);
    bookElement(
      "p",
      "Structure passed · " +
        report.lessons +
        " lessons · " +
        coverage.moves +
        " replay moves · " +
        coverage.exercises +
        " exercise references",
      summary,
    );
    bookElement(
      "p",
      source
        ? source.matched +
            " of " +
            source.total +
            " replays match · " +
            source.unused +
            " unused source rows · " +
            source.warnings +
            " extraction warnings"
        : "Source comparison pending. Choose a reference Markdown file.",
      summary,
    );
    if (source)
      bookElement(
        "small",
        session.referenceMode === "draft-extraction"
          ? "Using the draft extraction. Choose an independently checked reference to verify fidelity."
          : "Matches compare the diagram and move sequence in the supplied reference.",
        summary,
      );
    bookElement(
      "p",
      "Stockfish checked " +
        report.engine.checked +
        " of " +
        report.engine.total +
        " exercise starts. Each run checks up to 24 pending positions.",
      summary,
    );
    if (report.sourceEvidence.length) {
      const evidence = bookElement("details", undefined, findings);
      bookElement("summary", "Matched source pages", evidence);
      const rows = bookElement("ul", undefined, evidence);
      for (const match of report.sourceEvidence)
        bookElement(
          "li",
          match.title +
            " · Source page " +
            match.sourcePage +
            (match.printedPage ? " · Printed page " + match.printedPage : ""),
          rows,
        );
    }
    const count = bookElement("h3", "", findings);
    function updateCount() {
      count.textContent =
        report.findings.filter((item) => !item.reviewed).length +
        " findings to review";
    }

    const list = bookElement("ul", undefined, findings);
    for (const finding of report.findings) {
      const row = bookElement(
        "li",
        finding.kind + " · " + finding.message,
        list,
      );
      if (finding.reviewText) {
        const key = JSON.stringify(finding);
        const explanation = bookElement("blockquote", finding.reviewText, row);
        explanation.className = "layout-review-explanation";
        const label = bookElement(
          "label",
          undefined,
          row,
          "layout-review-toggle",
        );
        const checkbox = bookElement("input", undefined, label);
        checkbox.type = "checkbox";
        checkbox.checked = reviewed.has(key);
        bookElement("span", "Reviewed in this session", label);
        finding.reviewed = checkbox.checked;
        checkbox.onchange = () => {
          if (checkbox.checked) reviewed.add(key);
          else reviewed.delete(key);
          finding.reviewed = checkbox.checked;
          updateCount();
        };
      }
      if (onLesson && finding.lessonId)
        bookButton("Review " + finding.title, row, () => {
          dialog.close();
          onLesson(finding.lessonId);
        });
    }
    updateCount();
    engine.disabled = !report.engine.pending.length;
  }
  draw();
  dialog.showModal();
}
