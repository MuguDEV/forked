// Node 20+, no downloads. Share the browser's parser, validator and audit rules.
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const names = [
  "vendor/chess",
  "vendor/fflate",
  "app/catalog",
  "app/book-model",
  "app/packages",
  "app/book-archive",
  "app/positions",
  "app/daily",
  "books/ruy-lopez",
  "books/reference",
  "books/results",
  "books/reviews",
  "app/extract",
  "app/markdown",
  "app/generate",
  "app/layout-draft",
  "app/audit",
];
const runtime = vm.createContext({ console, TextDecoder, Uint8Array });
for (const name of names)
  vm.runInContext(
    fs.readFileSync(path.join(root, name + ".js"), "utf8"),
    runtime,
    { filename: name },
  );
const api = vm.runInContext(
  "({createLayoutDraft,applyLessonNote,lessonAuthorPrompt,assembleBook,encodeBookArchive,decodeBookArchive,dailyQueue,dayKey,nextReview,resolveDaily,buildPositions,positionKey,packageBook,migrateProgress,catalog,originalIndex,validate,audit,markdownSource,draft,Chess})",
  runtime,
);
module.exports = api;
if (require.main === module) {
  const [course, reference] = process.argv.slice(2);
  const read = (f) => fs.readFileSync(f, "utf8");
  const b = api.validate(
    course && course !== "--bundled"
      ? /[.]forked$/i.test(course)
        ? api.decodeBookArchive(fs.readFileSync(course))
        : JSON.parse(read(course))
      : api.catalog[0],
  );
  if (b.format === "forked-3") {
    if (reference)
      throw Error("The layout check expects references in the lesson package.");
    console.log(
      JSON.stringify(
        {
          book: b.title,
          sections: b.sections.length,
          lessons: b.sections.flatMap((s) => s.lessons).length,
          positions: b.positions.length,
          exercises: b.exercises.length,
        },
        null,
        2,
      ),
    );
    return;
  }
  const src = reference
    ? api.markdownSource(read(reference))
    : course && course !== "--bundled"
      ? b.reference
      : api.originalIndex;
  const a = api.audit(b, src);
  const { evidence, pending, ...summary } = a;
  console.log(
    JSON.stringify({ ...summary, uncachedPositions: pending.length }, null, 2),
  );
  const s = a.sourceCheck;
  if (
    !s ||
    !s.expected ||
    s.extra.length ||
    s.missing.length ||
    s.issues.length ||
    (s.chapterCount && s.chapterCount !== a.chapters)
  )
    process.exitCode = 2;
  else if (pending.length || a.flags.length || a.claims.length)
    process.exitCode = 3;
}
