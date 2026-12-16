// Build a fresh report from the package and optional reference. Imported notes
// and previous reports cannot give themselves a passing result.
function layoutVerification(book, reference = null, scores = {}) {
  validate(book);
  const lessons = book.sections.flatMap((section) => section.lessons);
  const positions = new Map(book.positions.map(({ id, fen }) => [id, fen]));
  const exercises = new Map(
    book.exercises.map((exercise) => [exercise.id, exercise]),
  );
  const findings = [],
    evidence = [],
    samples = new Map();
  const coverage = {
    replays: 0,
    moves: 0,
    exercises: 0,
    boardTasks: 0,
    quizzes: 0,
  };
  const source = reference
    ? {
        matched: 0,
        total: 0,
        missing: 0,
        unused: 0,
        warnings: reference.issues.length,
      }
    : null;
  const sourcePool = new Map();
  function signature(fen, moves) {
    return JSON.stringify([
      new Chess(fen).fen().split(" ").slice(0, 4).join(" "),
      moves,
    ]);
  }
  for (const row of reference?.rows || []) {
    const key = signature(row.fen || new Chess().fen(), row.moves);
    const group = sourcePool.get(key) || { rows: [], next: 0 };
    group.rows.push(row);
    sourcePool.set(key, group);
  }
  function flag(kind, message, lesson = null, reviewText = null) {
    findings.push({
      kind,
      message,
      lessonId: lesson?.id || null,
      title: lesson?.title || null,
      reviewText,
    });
  }
  for (const issue of reference?.issues || [])
    flag("Extraction", "Page " + issue.page + " · " + issue.reason);
  for (const lesson of lessons) {
    for (const block of lesson.blocks) {
      if (block.component === "chessboard") {
        coverage.replays++;
        coverage.moves += block.moves.length;
        for (const step of block.steps || []) {
          if (step.text)
            flag(
              "Walkthrough note",
              "Review the lesson explanation at ply " + step.ply + ".",
              lesson,
              step.text,
            );
        }
        if (source) {
          source.total++;
          const group = sourcePool.get(
            signature(positions.get(block.position), block.moves),
          );
          const row = group?.rows[group.next];
          if (row) {
            group.next++;
            source.matched++;
            evidence.push({
              lessonId: lesson.id,
              title: lesson.title,
              sourcePage: row.sourcePage,
              sourceLine: row.sourceLine,
              printedPage: row.page,
            });
          } else {
            source.missing++;
            flag(
              "Source",
              "No unused source row matches this starting position and move sequence.",
              lesson,
            );
          }
        }
      }
      if (block.component === "text") {
        const label = block.heading || "Teaching text";
        const kind =
          block.role === "ai-explanation"
            ? "AI teaching note"
            : "Teaching text";
        flag(
          kind,
          label +
            " · Check the claims and attribution against the source and board.",
          lesson,
          block.text,
        );
      }
      if (block.component === "board-task" || block.component === "quiz") {
        const boardTask = block.component === "board-task";
        coverage[boardTask ? "boardTasks" : "quizzes"]++;
        flag(
          "Answer review",
          block.question + " · Review the accepted answer and feedback.",
          lesson,
          block.feedback,
        );
      }
      if (block.component === "exercise") {
        const exercise = exercises.get(block.exercise);
        coverage.exercises++;
        flag(
          "Exercise review",
          exercise.title + " · Review the goal, hints and alternative answers.",
          lesson,
          exercise.explanation,
        );
        addExercise(exercise, lesson);
      }
    }
  }
  for (const exercise of exercises.values()) {
    if (samples.has(exercise.id)) continue;
    coverage.exercises++;
    flag(
      "Exercise review",
      exercise.title +
        " · This exercise is unlinked. Review the goal, hints and alternatives.",
      null,
      exercise.explanation,
    );
    addExercise(exercise, null);
  }
  for (const group of sourcePool.values()) {
    for (const row of group.rows.slice(group.next)) {
      source.unused++;
      flag(
        "Source",
        "Unused reference row on page " + row.sourcePage + " · " + row.name,
      );
    }
  }
  function addExercise(exercise, lesson) {
    if (samples.has(exercise.id)) return;
    const board = new Chess(exercise.fen),
      before = board.fen();
    const actual = board.move(exercise.moves[0], { strict: true });
    samples.set(exercise.id, {
      exerciseId: exercise.id,
      title: exercise.title,
      lessonId: lesson?.id || null,
      before,
      after: board.fen(),
      san: actual.san,
    });
  }
  const pending = new Set(),
    engineRows = [];
  for (const sample of samples.values()) {
    const before = scores[sample.before],
      after = scores[sample.after];
    for (const fen of [sample.before, sample.after])
      if (!scores[fen]) pending.add(fen);
    if (!before || !after) continue;
    const whiteToMove = new Chess(sample.before).turn() === "w";
    const lossCp = (before[1] - after[1]) * (whiteToMove ? 1 : -1);
    const alternative = before[2][0];
    const expected = new Chess(sample.before).move(sample.san, {
      strict: true,
    });
    const differs =
      alternative &&
      alternative !== expected.from + expected.to + (expected.promotion || "");
    if (differs && lossCp >= 80) {
      const move = new Chess(sample.before).move({
        from: alternative.slice(0, 2),
        to: alternative.slice(2, 4),
        promotion: alternative[4],
      });
      flag(
        "Engine",
        sample.title +
          " · Compare " +
          sample.san +
          " with " +
          move.san +
          " (score swing " +
          (lossCp / 100).toFixed(2) +
          ").",
        lessons.find(({ id }) => id === sample.lessonId),
      );
    }
    engineRows.push({
      ...sample,
      whiteScoreBefore: before[1],
      whiteScoreAfter: after[1],
      beforeDepth: before[0],
      afterDepth: after[0],
      alternative: alternative || null,
      lossCp,
    });
  }
  const engine = {
    engine: "Stockfish 17.1 Lite",
    targetDepth: 12,
    scoreConvention: "White centipawns. ±10000 represents mate.",
    scope: "First move of each exercise",
    total: samples.size,
    checked: engineRows.length,
    pending: [...pending],
    evidence: engineRows,
  };
  return {
    book: book.title,
    bookId: book.id,
    revision: book.revision,
    structure: "pass",
    lessons: lessons.length,
    positions: positions.size,
    coverage,
    source,
    sourceEvidence: evidence,
    engine,
    findings,
  };
}
