// Assign legacy IDs once in original order. Subsequent revisions carry them verbatim.
function upgradeBook(b, tone = 0) {
  if (b.format === "forked-2") return b;
  ensure(
    ["forked-1", "tempo-1"].includes(b.format),
    "Unsupported course format.",
  );
  b.format = "forked-2";
  b.revision = 1;
  b.cover = { tone: tone % 4 };
  b.introduction = b.chapters[0].plan;
  b.chapters.forEach((ch, c) => {
    ch.id = "chapter-" + (c + 1);
    ch.lines.forEach(
      (line, l) => (line.id = "line-" + (c + 1) + "-" + (l + 1)),
    );
  });
  b.games ??= [];
  b.games.forEach((g, i) => {
    g.id = "game-" + (i + 1);
    g.lineId = b.chapters[g.c].lines[g.l].id;
  });
  return b;
}
function indexBook(b) {
  const ids = new Set(),
    lines = new Map();
  function register(id) {
    ensure(
      typeof id === "string" && /^[a-z0-9-]{1,64}$/.test(id) && !ids.has(id),
      "Invalid or duplicate course item ID.",
    );
    ids.add(id);
  }
  ensure(
    Number.isSafeInteger(b.revision) && b.revision > 0,
    "Use a positive integer revision.",
  );
  ensure([0, 1, 2, 3].includes(b.cover?.tone), "Choose cover tone 0–3.");
  prose(b.introduction);
  b.chapters.forEach((ch, c) => {
    register(ch.id);
    ch.lines.forEach((line, l) => {
      register(line.id);
      lines.set(line.id, { c, l, line });
    });
  });
  for (const game of b.games) {
    register(game.id);
    const target = lines.get(game.lineId);
    ensure(target, "Game refers to an unknown line ID.");
    game.c = target.c;
    game.l = target.l;
  }
  if (b.exercises != null) checkExercises(b, register);
  if (b.reference) {
    ensure(Array.isArray(b.reference.rows), "Invalid package reference.");
    b.reference = portableReference(b.reference);
  }
  return lines;
}
// Exclude raw extraction text, images, source files and personal study data.
function portableReference(src) {
  if (!src) return null;
  return {
    scope: "Packaged move index",
    chapterCount: Number.isInteger(src.chapterCount)
      ? src.chapterCount
      : undefined,
    rows: src.rows.map(({ name, moves, page }) => {
      ensure(
        Array.isArray(moves) && moves.every((m) => typeof m === "string"),
        "Invalid reference moves.",
      );
      ensure(
        page == null || /^\d+$/.test(String(page)),
        "Invalid reference page.",
      );
      return { name: prose(name), moves, page };
    }),
    normal: [],
    issues: (src.issues || []).map(() => ({
      reason: "Check the original source",
      page: "?",
      raw: "Source text omitted",
    })),
  };
}
function packageBook(book, source) {
  const original = validate(JSON.parse(JSON.stringify(book)));
  const pick = (obj, keys) =>
    Object.fromEntries(keys.split(" ").map((k) => [k, obj[k]]));
  const b = pick(
    original,
    "format id revision title author side start introduction reference",
  );
  b.cover = { tone: original.cover.tone };
  b.exercises = (original.exercises || []).map((e) =>
    pick(
      e,
      "id type title source prompt fen options correct feedback moves hints explanation",
    ),
  );
  b.chapters = original.chapters.map((ch) => ({
    ...pick(ch, "id name plan"),
    lesson: pick(ch.lesson, "title idea example question answer"),
    lines: ch.lines.map((line) => pick(line, "id moves notes page sourcePage")),
  }));
  b.games = original.games.map((g) =>
    pick(g, "id lineId c l who event start moves notes"),
  );
  b.reference = portableReference(source || b.reference);
  const report = audit(b, b.reference);
  b.verification = {
    revision: b.revision,
    engine: report.engine,
    plies: report.plies,
    exercises: b.exercises.length,
    checked: report.checked,
    pending: report.pending.length,
    flags: report.flags,
    claims: report.claims,
    reviewed: report.reviewed,
    sourceCheck: report.sourceCheck,
  };
  return b;
}
function migrateProgress(old, b, state) {
  const next = indexBook(b),
    mapping = {},
    games = {};
  ensure(
    old.side === b.side && old.start === b.start,
    "Cannot change practice side or starting ply in an update.",
  );
  const unchanged = (x, y) =>
    ensure(
      y && x.moves.join(" ") === y.moves.join(" "),
      "Cannot remove or change moves for " +
        x.id +
        ". Keep existing lines and add a new ID.",
    );
  old.chapters.forEach((ch, c) =>
    ch.lines.forEach((line, l) => {
      const dest = next.get(line.id);
      unchanged(line, dest?.line);
      mapping[c + "-" + l] = dest.c + "-" + dest.l;
    }),
  );
  old.games.forEach((game, i) => {
    const j = b.games.findIndex((x) => x.id === game.id);
    unchanged(game, b.games[j]);
    games[i] = j;
  });
  function key(k) {
    ensure(
      Object.hasOwn(mapping, k),
      "Unknown saved position. Update stopped.",
    );
    return mapping[k];
  }
  const rekey = (obj) =>
    Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [key(k), v]));
  function position(p) {
    if (p.game != null) {
      const game = games[p.game],
        g = b.games[game];
      ensure(g, "Unknown saved game.");
      return { ...p, c: g.c, l: g.l, game };
    }
    const [c, l] = key(p.c + "-" + p.l)
      .split("-")
      .map(Number);
    return { ...p, c, l };
  }
  const { last, marks = [], done, review = {} } = state;
  return {
    mapping,
    games,
    state: {
      last: last ? position(last) : null,
      marks: marks.map(position),
      done: rekey(done),
      review: {
        ...review,
        cards: rekey(review.cards),
        log: (review.log || []).map((x) => ({ ...x, k: key(x.k) })),
      },
    },
  };
}
function installBook(b) {
  const i = uploads.findIndex((x) => x.id === b.id),
    old = uploads[i];
  if (!old) uniqueBook(b);
  else {
    ensure(
      isLayoutBook(old) === isLayoutBook(b),
      "This update changes the course format. Use a different book ID.",
    );
    ensure(
      b.revision > old.revision,
      "This course is already installed. Import a higher revision to update.",
    );
    ensure(
      normalizeTitle(old.title) === normalizeTitle(b.title) &&
        old.author === b.author,
      "Update title and author must match the installed book.",
    );
  }
  const copy = uploads.slice(),
    writes = [];
  if (old) {
    const prefix = packKey(old.id);
    const state = {};
    for (const field of ["last", "marks", "done", "review"]) {
      const raw = localStorage.getItem(prefix + "." + field);
      if (raw !== null) state[field] = JSON.parse(raw);
    }
    const migrated = isLayoutBook(b)
      ? { state: {} }
      : migrateProgress(old, b, state);
    if (
      !confirm(
        "Update " +
          old.title +
          " from revision " +
          old.revision +
          " to " +
          b.revision +
          "? Your previous course and progress will be backed up on this device.",
      )
    )
      return false;
    writes.push([
      prefix + ".backup",
      { book: old, state, mapping: migrated.mapping, games: migrated.games },
    ]);
    for (const [field, value] of Object.entries(migrated.state))
      writes.push([revisionKey(b) + "." + field, value]);
    copy[i] = b;
  } else copy.push(b);
  // Commit the library pointer last. A failed write leaves the current revision intact.
  ensure(
    localStorage.getItem(libraryKey) === librarySnapshot,
    "Library changed in another tab. Reload before importing.",
  );
  const originalSnapshot = librarySnapshot;
  const serialized =
    originalSnapshot === libraryDatabaseMarker ? null : JSON.stringify(copy);
  const useDatabase =
    serialized === null ||
    (typeof indexedDB !== "undefined" &&
      serialized.length > largeLibraryThreshold);
  const written = [];
  const backups = [];
  function rollback(error) {
    for (const key of written) localStorage.removeItem(key);
    throw error;
  }
  try {
    for (const [key, value] of writes) {
      if (useDatabase && key.endsWith(".backup")) {
        backups.push([key, value]);
        continue;
      }
      ensure(
        localStorage.getItem(key) === null,
        "A backup already exists. Update stopped.",
      );
      localStorage.setItem(key, JSON.stringify(value));
      written.push(key);
    }
    if (useDatabase)
      return writeLibraryDatabase(copy, b, backups, originalSnapshot).then(
        () => {
          librarySnapshot = libraryDatabaseMarker;
          return finish();
        },
        rollback,
      );
    localStorage.setItem(libraryKey, serialized);
    librarySnapshot = serialized;
    return finish();
  } catch (error) {
    return rollback(error);
  }
  function finish() {
    if (old) {
      uploads[i] = b;
      catalog[catalog.indexOf(old)] = b;
      cachedSources.delete(old.id);
    } else {
      uploads.push(b);
      catalog.push(b);
    }
    return true;
  }
}

// Exercises start directly from a diagram, independently of the repertoire tree.
function checkExercises(b, register) {
  ensure(Array.isArray(b.exercises), "Exercises must be an array.");
  for (const e of b.exercises) {
    register(e.id);
    ensure(
      ["strategy", "endgame", "tactics"].includes(e.type),
      "Unknown lesson type.",
    );
    for (const field of ["title", "source", "prompt", "fen", "explanation"])
      prose(e[field]);
    if (e.type === "strategy") {
      ensure(
        Array.isArray(e.options) &&
          e.options.length >= 2 &&
          e.options.length <= 6 &&
          Number.isInteger(e.correct) &&
          e.correct >= 0 &&
          e.correct < e.options.length &&
          Array.isArray(e.feedback) &&
          e.feedback.length === e.options.length,
        "Check the strategy choices and feedback.",
      );
      e.options.forEach(prose);
      e.feedback.forEach(prose);
    }
    ensure(
      Array.isArray(e.moves) &&
        e.moves.length % 2 === 1 &&
        e.moves.length < 100 &&
        Array.isArray(e.hints) &&
        e.hints.length === (e.moves.length + 1) / 2,
      "End on a learner move and give one hint per turn.",
    );
    e.hints.forEach(prose);
    const g = new Chess(e.fen);
    for (const san of e.moves) {
      ensure(
        !g.isGameOver() &&
          typeof san === "string" &&
          g.move(san, { strict: true }).san === san,
        "Invalid exercise move in " + e.id,
      );
    }
  }
}
