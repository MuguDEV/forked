function setupLayoutStudio(select) {
  const dialog = get("layoutStudio"),
    form = get("layoutDraftForm");
  const review = get("layoutDraftReview"),
    lessonPicker = get("layoutDraftLesson");
  const status = (message) => {
    get("layoutDraftStatus").textContent = message;
  };
  let draft, current;
  get("createLayout").onclick = () => {
    get("toolsMenu").close();
    dialog.showModal();
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    review.hidden = true;
    draft = null;
    const button = get("layoutDraftBuild");
    button.disabled = true;
    try {
      const file = get("layoutDraftFile").files[0];
      ensure(
        !file || file.size <= 2_000_000,
        "Choose a Markdown file no larger than 2 MB.",
      );
      const raw = file ? await file.text() : get("layoutDraftText").value;
      ensure(
        raw.trim() && raw.length <= 2_000_000,
        "Provide up to 2 MB of Markdown source.",
      );
      draft = createLayoutDraft(raw, {
        id: get("layoutDraftId").value.trim(),
        title: get("layoutDraftTitle").value.trim(),
        author: get("layoutDraftAuthor").value.trim(),
        category: get("layoutDraftCategory").value,
      });
      const lessons = draft.book.sections.flatMap((section) => section.lessons);
      lessonPicker.replaceChildren(
        ...lessons.map((lesson) => new Option(lesson.title, lesson.id)),
      );
      lessonPicker.onchange = showLesson;
      get("layoutDraftWarnings").innerHTML =
        details(
          "Source warnings",
          draft.issues.map(
            ({ page, raw, reason }) =>
              "Page " + page + " · " + reason + " · " + raw,
          ),
        ) +
        details(
          "Notation changes",
          draft.normal.map(
            ({ page, edits }) => "Page " + page + " · " + edits.join(", "),
          ),
        );
      showLesson();
      review.hidden = false;
      status(
        lessons.length +
          " lessons · " +
          draft.issues.length +
          " source warnings",
      );
    } catch (error) {
      status(error.message);
    } finally {
      button.disabled = false;
    }
  };
  function showLesson() {
    current = draft.book.sections
      .flatMap((section) => section.lessons)
      .find(({ id }) => id === lessonPicker.value);
    const reference = draft.references.get(current.id);
    get("layoutDraftSource").textContent = reference.source;
    get("layoutDraftPrompt").value = lessonAuthorPrompt(current, reference);
    const note = current.blocks.find(
      (block) => block.role === "ai-explanation",
    );
    get("layoutDraftNote").value = note
      ? JSON.stringify(
          { lessonId: current.id, heading: note.heading, text: note.text },
          null,
          2,
        )
      : "";
    const preview = get("layoutDraftBoard");
    preview.replaceChildren();
    renderBookBlock.chessboard(current.blocks[0], preview, draft.book);
    get("layoutDraftExplanation").textContent =
      note?.text || current.blocks[1].text;
  }
  get("layoutDraftApply").onclick = () => {
    try {
      applyLessonNote(current, get("layoutDraftNote").value);
      showLesson();
      status("AI teaching note added. Review its claims against the board.");
    } catch (error) {
      status(error.message);
    }
  };
  get("layoutDraftEdit").onclick = () =>
    showBookEditor(draft.book, current.id, draft.reference);
  get("layoutDraftVerify").onclick = () =>
    showLayoutVerification(draft.book, draft.reference, (id) => {
      lessonPicker.value = id;
      showLesson();
      lessonPicker.focus();
    });
  get("layoutDraftExport").onclick = () => {
    try {
      const archive = new Blob([encodeBookArchive(draft.book)], {
        type: "application/zip",
      });
      downloadBlob(draft.book.id + ".forked", archive);
      status("Draft archive exported.");
    } catch (error) {
      status(error.message);
    }
  };
  get("layoutDraftInstall").onclick = async () => {
    try {
      if (!(await installBook(validate(draft.book)))) return;
      dialog.close();
      select(draft.book);
    } catch (error) {
      status(error.message);
    }
  };
}
