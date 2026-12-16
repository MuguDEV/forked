let editorSession = null;
function showBookEditor(initialBook = null, lessonId = null, reference = null) {
  const dialog = get("bookEditor");
  if (editorSession && editorSession.source === initialBook) {
    dialog.showModal();
    editorSession.focusLesson(lessonId);
    return;
  }
  if (
    (editorSession?.dirty || editorSession?.hasPending()) &&
    !confirm(
      "Replace the open editor draft? Export it first if you want to keep its edits.",
    )
  )
    return;

  const state = {
    source: initialBook,
    dirty: false,
    focusLesson,
    hasPending: () => pending,
  };
  editorSession = state;
  let book = null,
    sectionIndex = 0,
    lessonIndex = 0,
    blockIndex = 0;
  let tab = "lessons",
    pending = false,
    resourceIndex = 0,
    resourceType = "positions";
  let walkthroughKey = null,
    walkthroughPly = 0;
  let editLesson = false,
    previewWidth = "wide";
  dialog.replaceChildren();
  const header = bookElement("div", undefined, dialog, "row cap");
  bookElement("h2", "Book editor", header).id = "bookEditorTitle";
  bookButton("Close", header, () => requestClose());
  const bookFiles = bookElement(
    "details",
    undefined,
    dialog,
    "book-editor-files",
  );
  bookFiles.open = !initialBook;
  bookElement("summary", "Open a book file or create a new book", bookFiles);
  const toolbar = bookElement(
    "div",
    undefined,
    bookFiles,
    "row book-editor-toolbar",
  );
  const picker = bookElement("label", "Open .forked or JSON", toolbar);
  const input = bookElement("input", undefined, picker);
  input.type = "file";
  input.accept = ".forked,.json";
  bookButton("New book", toolbar, () =>
    load({
      format: "forked-3",
      id: editorId("book"),
      title: "Untitled chess book",
      author: "Personal study",
      category: "mixed",
      revision: 1,
      cover: { tone: 0 },
      introduction: "Introduce your book here.",
      sections: [newSection()],
      positions: [],
      exercises: [],
    }),
  );
  const status = bookElement(
    "p",
    "Choose a book file or create a new book.",
    dialog,
  );
  status.setAttribute("role", "status");
  const workspace = bookElement("div", undefined, dialog);
  const message = (text) => {
    status.textContent = text;
  };
  function newLesson() {
    return {
      id: editorId("lesson"),
      title: "New lesson",
      layout: "stack",
      blocks: [newEditorBlock("text")],
    };
  }
  function newSection() {
    return {
      id: editorId("section"),
      title: "New section",
      lessons: [newLesson()],
    };
  }
  function canDiscard() {
    return !pending || confirm("Discard changes in the current form?");
  }
  function requestClose() {
    dialog.close();
  }
  dialog.oncancel = (event) => {
    event.preventDefault();
    requestClose();
  };
  function load(candidate, targetId, force = false) {
    if (
      !force &&
      (state.dirty || pending) &&
      !confirm("Replace the current editor draft?")
    )
      return;
    ensure(
      isLayoutBook(candidate),
      "Open a forked-3 layout book in the editor.",
    );
    const copy = validate(structuredClone(candidate));
    const installed = uploads.find((item) => item.id === copy.id);
    if (installed)
      copy.revision = Math.max(copy.revision, installed.revision + 1);
    book = copy;
    if (candidate !== initialBook) reference = null;
    bookFiles.open = false;
    sectionIndex = lessonIndex = blockIndex = resourceIndex = 0;
    pending = state.dirty = false;
    tab = "lessons";
    if (targetId) focusLesson(targetId);
    else render();
    message("Editing revision " + book.revision + ".");
  }
  function focusLesson(id) {
    if (!id || pending) return;
    const index = book?.sections.findIndex((section) =>
      section.lessons.some((lesson) => lesson.id === id),
    );
    if (index == null || index < 0) return;
    sectionIndex = index;
    lessonIndex = book.sections[index].lessons.findIndex(
      (lesson) => lesson.id === id,
    );
    blockIndex = 0;
    tab = "lessons";
    render();
  }
  function lessonOf(candidate) {
    return candidate.sections[sectionIndex].lessons[lessonIndex];
  }
  function commit(edit, navigate = () => {}) {
    try {
      const candidate = structuredClone(book);
      edit(candidate);
      book = validate(candidate);
      pending = false;
      state.dirty = true;
      navigate();
      render();
      message("Changes applied to draft.");
    } catch (error) {
      message(error.message);
    }
  }
  function structural(edit, navigate) {
    if (canDiscard()) commit(edit, navigate);
  }
  async function ready(action) {
    if (pending) {
      message("Apply the current form before continuing.");
      return;
    }
    try {
      await action();
    } catch (error) {
      message(error.message);
    }
  }
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = true;
    try {
      ensure(file.size <= 3_000_000, "Choose a book file no larger than 3 MB.");
      const next = /\.forked$/i.test(file.name)
        ? decodeBookArchive(new Uint8Array(await file.arrayBuffer()))
        : JSON.parse(await file.text());
      load(next);
    } catch (error) {
      message(error.message);
    } finally {
      input.disabled = false;
      input.value = "";
    }
  };
  function selectControl(parent, label, options, current, onChange) {
    const wrapper = bookElement("label", label, parent);
    const control = bookElement("select", undefined, wrapper);
    for (const option of options) {
      const [value, text] = Array.isArray(option) ? option : [option, option];
      control.add(new Option(text, value));
    }
    control.value = current;
    if (onChange)
      control.onchange = () => {
        if (canDiscard()) {
          pending = false;
          onChange(control.value);
          render();
        } else control.value = current;
      };
    return control;
  }
  function form(parent, fields, data, apply) {
    const node = bookElement("form", undefined, parent, "book-editor-form");
    const inputs = fields.map((field) => {
      if (field.options)
        return selectControl(
          node,
          field.label,
          field.options,
          data[field.key] ?? "",
        );
      const label = bookElement("label", field.label, node);
      const control = bookElement(
        field.type === "textarea" ? "textarea" : "input",
        undefined,
        label,
      );
      if (field.type === "textarea") control.rows = 3;
      else control.type = field.type || "text";
      control.value = field.format
        ? field.format(data[field.key])
        : (data[field.key] ?? "");
      control.required = !field.optional;
      return control;
    });
    const submit = bookElement("button", "Apply changes", node, "cta");
    submit.type = "submit";
    node.oninput = () => {
      pending = true;
      message("Apply changes to update the preview.");
    };
    node.onsubmit = (event) => {
      event.preventDefault();
      const values = {};
      fields.forEach((field, index) => {
        const value = inputs[index].value.trim();
        values[field.key] = field.parse
          ? field.parse(value)
          : value || undefined;
      });
      commit((next) => apply(next, values));
    };
  }
  function render() {
    workspace.replaceChildren();
    if (!book) return;
    const actions = bookElement(
      "div",
      undefined,
      workspace,
      "row book-editor-toolbar",
    );
    bookButton("Verify draft", actions, () =>
      ready(() => showLayoutVerification(book, reference, focusLesson)),
    );
    bookButton("Export draft .forked", actions, () =>
      ready(() => {
        downloadBlob(
          book.id + ".forked",
          new Blob([encodeBookArchive(book)], { type: "application/zip" }),
        );
        state.dirty = false;
        message("Draft archive exported.");
      }),
    );
    bookButton("Install revision", actions, (event) =>
      ready(async () => {
        const candidate = validate(structuredClone(book));
        event.currentTarget.disabled = true;
        const button = event.currentTarget;
        try {
          if (!(await installBook(candidate))) return;
        } finally {
          button.disabled = false;
        }
        editorSession = null;
        dialog.close();
        const hash = "#/" + book.id + "/" + lessonOf(book).id;
        if (active?.id === book.id) {
          history.replaceState(null, "", hash);
          location.reload();
        } else location.hash = hash;
      }),
    );
    const tabs = bookElement(
      "div",
      undefined,
      workspace,
      "row book-editor-toolbar",
    );
    for (const [id, label] of [
      ["lessons", "Lessons"],
      ["metadata", "Book details"],
      ["resources", "Positions & exercises"],
    ]) {
      const button = bookButton(label, tabs, () => {
        if (!canDiscard()) return;
        pending = false;
        tab = id;
        render();
      });
      button.setAttribute("aria-pressed", String(tab === id));
    }
    if (tab === "lessons") {
      bookButton("Jump to preview", tabs, () =>
        workspace.querySelector(".book-editor-preview-title")?.focus(),
      );
    }
    if (tab === "metadata") renderMetadata();
    else if (tab === "resources") renderResources();
    else renderLessons();
  }
  function renderMetadata() {
    const installed = uploads.some((item) => item.id === book.id);
    const fields = [
      { key: "title", label: "Book title" },
      { key: "author", label: "Author" },
      { key: "category", label: "Book type", options: editorCategories },
      { key: "introduction", label: "Introduction", type: "textarea" },
      {
        key: "tone",
        label: "Cover tone",
        options: [
          [0, "Pine"],
          [1, "Terracotta"],
          [2, "Blue"],
          [3, "Ochre"],
        ],
        parse: Number,
      },
    ];
    const allowed = installed ? fields.slice(2) : fields;
    bookElement(
      "p",
      "Book ID " + book.id + " · Revision " + book.revision,
      workspace,
    );
    form(
      workspace,
      allowed,
      { ...book, tone: String(book.cover.tone) },
      (next, { tone, ...values }) => {
        Object.assign(next, values, { cover: { tone } });
      },
    );
  }
  function renderResources() {
    selectControl(
      workspace,
      "Resource type",
      [
        ["positions", "Positions"],
        ["exercises", "Exercises"],
      ],
      resourceType,
      (value) => {
        resourceType = value;
        resourceIndex = 0;
      },
    );
    const items = book[resourceType];
    if (items.length)
      selectControl(
        workspace,
        "Edit resource",
        items.map((item, index) => [index, item.title || item.id]),
        resourceIndex,
        (value) => (resourceIndex = Number(value)),
      );
    if (resourceType === "positions") {
      bookButton("Add position", workspace, () =>
        structural(
          (next) => {
            next.positions.push({
              id: editorId("position"),
              fen: new Chess().fen(),
            });
          },
          () => {
            resourceIndex = items.length;
          },
        ),
      );
      if (items.length)
        form(
          workspace,
          [{ key: "fen", label: "Position FEN" }],
          items[resourceIndex],
          (next, values) => {
            Object.assign(next.positions[resourceIndex], values);
          },
        );
    } else {
      const type = selectControl(
        workspace,
        "New exercise type",
        ["tactics", "endgame", "strategy"],
        "tactics",
      );
      bookButton("Add exercise", workspace, () =>
        structural(
          (next) => {
            const exercise = {
              id: editorId("exercise"),
              type: type.value,
              title: "New exercise",
              source: "Original material",
              fen: new Chess().fen(),
              prompt: "Play the example move.",
              moves: ["e4"],
              hints: ["Start with the king's pawn."],
              explanation: "The pawn advances to e4.",
            };
            if (type.value === "strategy")
              Object.assign(exercise, {
                options: ["Advance the king's pawn", "Advance the a-pawn"],
                correct: 0,
                feedback: ["Play e4.", "Look for a central move."],
              });
            next.exercises.push(exercise);
          },
          () => {
            resourceIndex = items.length;
          },
        ),
      );
      if (items.length)
        form(
          workspace,
          editorExerciseFields(items[resourceIndex]),
          items[resourceIndex],
          (next, values) => {
            Object.assign(next.exercises[resourceIndex], values);
          },
        );
    }
  }
  function renderLessons() {
    const section = book.sections[sectionIndex],
      lesson = lessonOf(book);
    const outline = bookElement(
      "div",
      undefined,
      workspace,
      "book-editor-outline",
    );
    selectControl(
      outline,
      "Section",
      book.sections.map((item, index) => [index, item.title]),
      sectionIndex,
      (value) => {
        sectionIndex = Number(value);
        lessonIndex = blockIndex = 0;
      },
    );
    selectControl(
      outline,
      "Lesson",
      section.lessons.map((item, index) => [index, item.title]),
      lessonIndex,
      (value) => {
        lessonIndex = Number(value);
        blockIndex = 0;
      },
    );
    const outlineActions = bookElement(
      "div",
      undefined,
      workspace,
      "row book-editor-toolbar",
    );
    bookButton("Add section", outlineActions, () =>
      structural(
        (next) => next.sections.push(newSection()),
        () => {
          sectionIndex = book.sections.length - 1;
          lessonIndex = blockIndex = 0;
          editLesson = true;
        },
      ),
    );
    bookButton("Add lesson", outlineActions, () =>
      structural(
        (next) => next.sections[sectionIndex].lessons.push(newLesson()),
        () => {
          lessonIndex = book.sections[sectionIndex].lessons.length - 1;
          blockIndex = 0;
          editLesson = true;
        },
      ),
    );
    function moveItem(list, index, offset) {
      [list[index], list[index + offset]] = [list[index + offset], list[index]];
    }
    function movementControls(parent, label, index, length, move) {
      bookButton(label + " up", parent, () => move(-1)).disabled = index === 0;
      bookButton(label + " down", parent, () => move(1)).disabled =
        index + 1 === length;
    }
    movementControls(
      outlineActions,
      "Section",
      sectionIndex,
      book.sections.length,
      (offset) =>
        structural(
          (next) => moveItem(next.sections, sectionIndex, offset),
          () => {
            sectionIndex += offset;
          },
        ),
    );
    movementControls(
      outlineActions,
      "Lesson",
      lessonIndex,
      section.lessons.length,
      (offset) =>
        structural(
          (next) =>
            moveItem(next.sections[sectionIndex].lessons, lessonIndex, offset),
          () => {
            lessonIndex += offset;
          },
        ),
    );

    const removeLesson = bookButton("Remove lesson", outlineActions, () => {
      if (!confirm("Remove this lesson from the draft?")) return;
      structural(
        (next) => next.sections[sectionIndex].lessons.splice(lessonIndex, 1),
        () => {
          lessonIndex = Math.min(
            lessonIndex,
            book.sections[sectionIndex].lessons.length - 1,
          );
          blockIndex = 0;
        },
      );
    });
    removeLesson.disabled = section.lessons.length === 1;
    const removeSection = bookButton("Remove section", outlineActions, () => {
      if (!confirm("Remove this section and its lessons from the draft?"))
        return;
      structural(
        (next) => next.sections.splice(sectionIndex, 1),
        () => {
          sectionIndex = Math.min(sectionIndex, book.sections.length - 1);
          lessonIndex = blockIndex = 0;
        },
      );
    });
    removeSection.disabled = book.sections.length === 1;

    const columns = bookElement(
      "div",
      undefined,
      workspace,
      "book-editor-columns",
    );
    const inspector = bookElement(
      "section",
      undefined,
      columns,
      "book-editor-panel",
    );
    const controls = bookElement(
      "div",
      undefined,
      inspector,
      "row book-editor-toolbar",
    );
    bookButton(editLesson ? "Edit blocks" : "Lesson settings", controls, () => {
      if (!canDiscard()) return;
      pending = false;
      editLesson = !editLesson;
      render();
    });
    if (editLesson) {
      form(
        inspector,
        [
          { key: "sectionTitle", label: "Section title" },
          { key: "title", label: "Lesson title" },
          {
            key: "layout",
            label: "Lesson layout",
            options: ["stack", "split"],
          },
        ],
        { ...lesson, sectionTitle: section.title },
        (next, { sectionTitle, ...values }) => {
          next.sections[sectionIndex].title = sectionTitle;
          Object.assign(lessonOf(next), values);
        },
      );
    } else {
      selectControl(
        inspector,
        "Block",
        lesson.blocks.map((block, index) => [
          index,
          index + 1 + ". " + editorBlockNames[block.component],
        ]),
        blockIndex,
        (value) => (blockIndex = Number(value)),
      );
      const blockActions = bookElement(
        "div",
        undefined,
        inspector,
        "row book-editor-toolbar",
      );
      movementControls(
        blockActions,
        "Block",
        blockIndex,
        lesson.blocks.length,
        (offset) =>
          structural(
            (next) => moveItem(lessonOf(next).blocks, blockIndex, offset),
            () => {
              blockIndex += offset;
            },
          ),
      );
      bookButton("Remove block", blockActions, () => {
        if (confirm("Remove this block from the draft?"))
          structural(
            (next) => lessonOf(next).blocks.splice(blockIndex, 1),
            () => {
              blockIndex = Math.min(
                blockIndex,
                lessonOf(book).blocks.length - 1,
              );
            },
          );
      }).disabled = lesson.blocks.length === 1;
      const type = selectControl(
        inspector,
        "New block type",
        Object.entries(editorBlockNames),
        "text",
      );
      bookButton("Add block", inspector, () =>
        structural(
          (next) => {
            lessonOf(next).blocks.push(newEditorBlock(type.value, next));
          },
          () => {
            blockIndex = lessonOf(book).blocks.length - 1;
          },
        ),
      );
      const current = lesson.blocks[blockIndex];
      const key = lesson.id + ":" + blockIndex;
      if (current.component === "chessboard") {
        bookButton(
          walkthroughKey === key ? "Board settings" : "Edit walkthrough",
          inspector,
          () => {
            if (!canDiscard()) return;
            pending = false;
            walkthroughKey = walkthroughKey === key ? null : key;
            walkthroughPly = 0;
            render();
          },
        );
      }
      if (current.component === "chessboard" && walkthroughKey === key) {
        const ply = Math.min(walkthroughPly, current.moves.length);
        selectControl(
          inspector,
          "Walkthrough move",
          [
            [0, "Starting position"],
            ...current.moves.map((move, index) => [
              index + 1,
              index + 1 + " · " + move,
            ]),
          ],
          ply,
          (value) => {
            walkthroughPly = Number(value);
          },
        );
        const existing = current.steps?.find((step) => step.ply === ply) || {};
        form(
          inspector,
          [
            {
              key: "text",
              label: "Step explanation",
              type: "textarea",
              optional: true,
            },
            {
              key: "squares",
              label: "Highlighted squares",
              optional: true,
              parse: editorTokens,
            },
            {
              key: "arrows",
              label: "Arrows (example a2-a4)",
              optional: true,
              format: (arrows = []) =>
                arrows.map(({ from, to }) => from + "-" + to).join(" "),
              parse: (value) =>
                editorTokens(value).map((token) => {
                  const [from, to, extra] = token.split("-");
                  return { from, to: extra === undefined ? to : null };
                }),
            },
          ],
          { ...existing },
          (draft, values) => {
            const block = lessonOf(draft).blocks[blockIndex];
            const rest = (block.steps || []).filter((step) => step.ply !== ply);
            if (values.text || values.squares.length || values.arrows.length) {
              const step = {
                ply,
                squares: values.squares,
                arrows: values.arrows,
              };
              if (values.text) step.text = values.text;
              rest.push(step);
            }
            block.steps = rest.sort((a, b) => a.ply - b.ply);
          },
        );
      } else
        form(
          inspector,
          editorBlockFields(current, book),
          current,
          (next, values) => {
            const updated = { ...lessonOf(next).blocks[blockIndex], ...values };
            for (const key of Object.keys(updated))
              if (updated[key] === undefined || updated[key] === "")
                delete updated[key];
            lessonOf(next).blocks[blockIndex] = updated;
          },
        );
    }

    const panel = bookElement(
      "section",
      undefined,
      columns,
      "book-editor-panel",
    );
    bookElement(
      "h3",
      "Lesson preview",
      panel,
      "book-editor-preview-title",
    ).tabIndex = -1;
    selectControl(
      panel,
      "Preview width",
      [
        ["wide", "Wide"],
        ["narrow", "Phone"],
      ],
      previewWidth,
      (width) => (previewWidth = width),
    );
    const preview = bookElement(
      "div",
      undefined,
      panel,
      "book-editor-preview preview-" + previewWidth,
    );
    bookElement("h4", lesson.title, preview);
    const blocks = bookElement(
      "div",
      undefined,
      preview,
      "book-blocks book-" + lesson.layout,
    );
    for (const block of lesson.blocks) {
      const node = bookElement(
        "section",
        undefined,
        blocks,
        "book-block book-component-" + block.component,
      );
      // Exercise previews use the learner's board without recording a result.
      if (block.component === "exercise") {
        const exercise = book.exercises.find(
          (item) => item.id === block.exercise,
        );
        bookElement("h3", exercise.title, node);
        bookElement("p", exercise.prompt, node);
        bookDiagram(node, new Chess(exercise.fen));
      } else {
        renderBookBlock[block.component](block, node, book);
        if (
          block === lesson.blocks[blockIndex] &&
          walkthroughKey === lesson.id + ":" + blockIndex &&
          block.steps?.length
        ) {
          const jump = node.querySelector(".book-walkthrough-picker");
          if (jump) {
            jump.value = Math.min(walkthroughPly, block.moves.length);
            jump.dispatchEvent(new Event("change"));
          }
        }
      }
    }
  }
  try {
    if (initialBook) load(initialBook, lessonId, true);
  } catch (error) {
    message(error.message);
  }
  dialog.showModal();
}
