// The repertoire data is the migration source. The layout edition uses the
// same identity and line IDs, while the original reader keeps its study state.
let cachedRuyLayout;
function migrateRuyLayout(original) {
  const position = { id: "initial-board", fen: new Chess().fen() };
  function text(heading, value, source) {
    return {
      component: "text",
      heading,
      text: value,
      source,
      role: "original",
    };
  }
  function board(moves, notes) {
    return { component: "chessboard", position: position.id, moves, notes };
  }
  const sections = original.chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.name,
    lessons: [
      {
        id: "overview-" + chapter.id,
        title: chapter.lesson.title,
        layout: "stack",
        blocks: [
          text("Chapter plan", chapter.plan, "Forked course commentary"),
          text("Key idea", chapter.lesson.idea, "Forked course commentary"),
          text(
            "Compare the lines",
            chapter.lesson.example,
            "Forked course commentary",
          ),
          text(
            chapter.lesson.question,
            chapter.lesson.answer,
            "Forked course commentary",
          ),
        ],
      },
      ...chapter.lines.map((line, index) => ({
        id: line.id,
        title: "Line " + (index + 1) + " · " + line.moves.slice(-3).join(" "),
        layout: "split",
        blocks: [
          board(line.moves, line.notes),
          text(
            "What to look for",
            chapter.plan,
            "Forked course commentary · Repertoire index page " + line.page,
          ),
        ],
      })),
    ],
  }));
  sections.push(
    {
      id: "master-games",
      title: "Master games",
      lessons: original.games.map((game) => ({
        id: game.id,
        title: game.who,
        layout: "stack",
        blocks: [
          {
            component: "text",
            heading: "Game details",
            text: game.event,
            role: "game-move",
          },
          board(
            game.moves,
            game.moves.map((_, index) => game.notes[index + 1] || ""),
          ),
        ],
      })),
    },
    {
      id: "skill-exercises",
      title: "Skill exercises",
      lessons: original.exercises.map((exercise) => ({
        id: "lesson-" + exercise.id,
        title: exercise.title,
        layout: "stack",
        blocks: [
          text("Exercise", exercise.prompt, exercise.source),
          {
            component: "exercise",
            exercise: exercise.id,
            label: "Start exercise",
          },
        ],
      })),
    },
  );
  return validate(
    structuredClone({
      format: "forked-3",
      id: original.id,
      revision: original.revision,
      title: original.title,
      author: original.author,
      category: "opening",
      cover: original.cover,
      introduction: original.introduction,
      positions: [position],
      sections,
      exercises: original.exercises,
    }),
  );
}
function layoutEdition(book) {
  if (isLayoutBook(book)) return book;
  if (book?.id === "ruy-lopez")
    return (cachedRuyLayout ||= migrateRuyLayout(book));
  return null;
}
function editionPracticeState(book) {
  if (book.id !== "ruy-lopez") return { done: [], last: null };
  const original = catalog.find(
    (item) => item.id === book.id && !isLayoutBook(item),
  );
  if (!original) return { done: [], last: null };
  const key = packKey(original.id),
    done = read(key + ".done", {}),
    last = read(key + ".last", null);
  return {
    done: original.chapters.flatMap((chapter, c) =>
      chapter.lines.filter((_, l) => done[c + "-" + l]).map((line) => line.id),
    ),
    last: last ? original.chapters[last.c]?.lines[last.l]?.id : null,
  };
}
