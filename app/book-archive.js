const bookArchiveLimits = {
  compressed: 3_000_000,
  expanded: 4_000_000,
  files: 2048,
};
const bookEntryNames = [
  "manifest.json",
  "navigation.json",
  "positions.json",
  "exercises.json",
];
function bookLessonPath(id) {
  bookId(id);
  return "layouts/" + id + ".json";
}
function assembleBook(readEntry, hasEntry) {
  const manifest = readEntry("manifest.json");
  ensure(isLayoutBook(manifest), "Use a forked-3 manifest.");
  const navigation = readEntry("navigation.json");
  bookList(navigation, 1, 80, "Sections");
  const sections = navigation.map((section) => {
    bookFields(section, ["id", "title", "lessons"], "Section navigation");
    bookList(section.lessons, 1, 200, "Lessons");
    const lessons = section.lessons.map((id) => {
      const lesson = readEntry(bookLessonPath(id));
      ensure(
        lesson?.id === id,
        "Navigation and lesson file IDs differ for " + id + ".",
      );
      return lesson;
    });
    return { ...section, lessons };
  });
  return validate({
    ...manifest,
    sections,
    positions: readEntry("positions.json"),
    exercises: hasEntry("exercises.json") ? readEntry("exercises.json") : [],
  });
}
function encodeBookArchive(book) {
  ensure(isLayoutBook(book), "Only forked-3 books export as archives.");
  const { sections, positions, exercises, chapters, games, ...manifest } =
    validate(book);
  const files = Object.create(null);
  let total = 0;
  function writeEntry(name, value) {
    const bytes = fflate.strToU8(JSON.stringify(value, null, 2) + "\n");
    total += bytes.length;
    ensure(total <= bookArchiveLimits.expanded, "Book data exceeds 4 MB.");
    files[name] = bytes;
  }
  writeEntry("manifest.json", manifest);
  writeEntry(
    "navigation.json",
    sections.map(({ id, title, lessons }) => ({
      id,
      title,
      lessons: lessons.map((lesson) => lesson.id),
    })),
  );
  writeEntry("positions.json", positions);
  if (exercises.length) writeEntry("exercises.json", exercises);
  for (const section of sections)
    for (const lesson of section.lessons)
      writeEntry(bookLessonPath(lesson.id), lesson);
  ensure(
    Object.keys(files).length <= bookArchiveLimits.files,
    "Too many files in book archive.",
  );
  const bytes = fflate.zipSync(files, { level: 6 });
  ensure(
    bytes.length <= bookArchiveLimits.compressed,
    "Book archive exceeds 3 MB.",
  );
  return bytes;
}
function decodeBookArchive(bytes) {
  ensure(
    bytes.length <= bookArchiveLimits.compressed,
    "Book archive exceeds 3 MB.",
  );
  const names = new Set();
  let expanded = 0;
  const files = fflate.unzipSync(bytes, {
    filter(entry) {
      const name = entry.name;
      // Directory entries created by desktop ZIP tools are harmless and unnecessary.
      if (name === "layouts/" && !entry.originalSize) return false;
      ensure(
        bookEntryNames.includes(name) ||
          /^layouts\/[a-z0-9][a-z0-9-]{0,63}\.json$/.test(name),
        "Unsupported file in .forked archive.",
      );
      ensure(!names.has(name), "Duplicate file in .forked archive.");
      names.add(name);
      expanded += entry.originalSize;
      ensure(
        names.size <= bookArchiveLimits.files &&
          expanded <= bookArchiveLimits.expanded,
        "Book archive exceeds its expanded size or file limit.",
      );
      return true;
    },
  });
  const used = new Set();
  const book = assembleBook(
    (name) => {
      ensure(Object.hasOwn(files, name), "Missing book file " + name + ".");
      used.add(name);
      return JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(files[name]),
      );
    },
    (name) => Object.hasOwn(files, name),
  );
  ensure(
    used.size === names.size,
    "Book archive has an unreferenced lesson file.",
  );
  return book;
}
