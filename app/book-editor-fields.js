const editorCategories = [
  "opening",
  "strategy",
  "endgame",
  "tactics",
  "games",
  "calculation",
  "fundamentals",
  "mixed",
];
const editorRoles = [
  "",
  "author-recommendation",
  "game-move",
  "ai-explanation",
  "engine-analysis",
  "original",
];
const editorBlockNames = {
  text: "Explanation",
  chessboard: "Replay board",
  quiz: "Quiz",
  exercise: "Exercise link",
  "board-task": "Board task",
};
const editorLines = (value) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
const editorTokens = (value) => value.trim().split(/\s+/).filter(Boolean);

function editorId(prefix) {
  return (
    prefix +
    "-" +
    Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("")
  );
}
function editorBlockFields(block, book) {
  function select(key, label, items) {
    return { key, label, options: items };
  }
  const positions = book.positions.map((p, index) => [
    p.id,
    "Position " + (index + 1) + " · " + p.id,
  ]);
  const exercises = book.exercises.map((e) => [e.id, e.title]);
  if (block.component === "text")
    return [
      { key: "heading", label: "Heading", optional: true },
      { key: "text", label: "Explanation", type: "textarea" },
      { key: "source", label: "Citation", optional: true },
      select(
        "role",
        "Attribution",
        editorRoles.map((role) => [
          role,
          attributionLabels[role] || "Unspecified",
        ]),
      ),
    ];
  if (block.component === "chessboard")
    return [
      select("position", "Position", positions),
      {
        key: "moves",
        label: "Moves in SAN",
        parse: editorTokens,
        optional: true,
      },
    ];
  if (block.component === "exercise")
    return [
      select("exercise", "Exercise", exercises),
      { key: "label", label: "Button label" },
    ];
  if (block.component === "quiz")
    return [
      { key: "question", label: "Question" },
      {
        key: "choices",
        label: "Choices, one per line",
        type: "textarea",
        format: (items) => items.join("\n"),
        parse: editorLines,
      },
      {
        key: "answer",
        label: "Correct choice number",
        type: "number",
        format: (n) => n + 1,
        parse: (value) => Number(value) - 1,
      },
      { key: "feedback", label: "Feedback", type: "textarea" },
    ];
  return [
    select("position", "Position", positions),
    select("mode", "Interaction", ["squares", "piece", "arrow"]),
    { key: "question", label: "Question" },
    {
      key: "answers",
      label: "Accepted answers, one set per line",
      type: "textarea",
      format: (items) => items.map((item) => item.join(" ")).join("\n"),
      parse: (value) => editorLines(value).map(editorTokens),
    },
    { key: "hint", label: "Hint", optional: true },
    { key: "feedback", label: "Feedback", type: "textarea" },
  ];
}

function editorExerciseFields(exercise) {
  const fields = [
    { key: "title", label: "Exercise title" },
    { key: "source", label: "Citation" },
    { key: "fen", label: "Starting FEN" },
    { key: "prompt", label: "Prompt", type: "textarea" },
    { key: "moves", label: "Moves in SAN", parse: editorTokens },
    {
      key: "hints",
      label: "Hints, one per learner move",
      type: "textarea",
      format: (items) => items.join("\n"),
      parse: editorLines,
    },
    { key: "explanation", label: "Explanation", type: "textarea" },
  ];
  if (exercise.type === "strategy")
    fields.push(
      {
        key: "options",
        label: "Plans, one per line",
        type: "textarea",
        format: (items) => items.join("\n"),
        parse: editorLines,
      },
      {
        key: "correct",
        label: "Correct plan number",
        type: "number",
        format: (n) => n + 1,
        parse: (value) => Number(value) - 1,
      },
      {
        key: "feedback",
        label: "Plan feedback, one per line",
        type: "textarea",
        format: (items) => items.join("\n"),
        parse: editorLines,
      },
    );
  return fields;
}

function newEditorBlock(component, book) {
  if (component === "text")
    return { component, text: "Add your lesson explanation." };
  if (component === "quiz")
    return {
      component,
      question: "Write a question",
      choices: ["First answer", "Second answer"],
      answer: 0,
      feedback: "Explain the correct answer.",
    };
  if (component === "exercise") {
    ensure(
      book.exercises.length,
      "Create an exercise in Positions & exercises first.",
    );
    return {
      component,
      exercise: book.exercises[0].id,
      label: "Start exercise",
    };
  }
  ensure(
    book.positions.length,
    "Create a position in Positions & exercises first.",
  );
  const position = book.positions[0];
  if (component === "chessboard")
    return { component, position: position.id, moves: [] };
  return {
    component,
    position: position.id,
    mode: "squares",
    question: "Choose a square",
    answers: [["e4"]],
    feedback: "Explain the answer.",
  };
}
