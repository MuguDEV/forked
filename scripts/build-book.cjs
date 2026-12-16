// Assemble a directory of editable JSON files into an importable book.
const fs = require("node:fs");
const path = require("node:path");
const { validate } = require("./check.cjs");
function buildBook(directory) {
  function read(file) {
    return JSON.parse(fs.readFileSync(path.join(directory, file), "utf8"));
  }
  const sections = read("navigation.json").map((section) => ({
    ...section,
    lessons: section.lessons.map((id) => {
      if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id))
        throw Error("Invalid lesson ID in navigation.");
      const lesson = read("layouts/" + id + ".json");
      if (lesson.id !== id)
        throw Error("Navigation and lesson file IDs differ for " + id + ".");
      return lesson;
    }),
  }));
  const exerciseFile = path.join(directory, "exercises.json");
  const manifest = read("manifest.json");
  if (manifest.format !== "forked-3")
    throw Error("Build requires a forked-3 manifest.");
  return validate({
    ...manifest,
    sections,
    positions: read("positions.json"),
    exercises: fs.existsSync(exerciseFile) ? read("exercises.json") : [],
  });
}
module.exports = { buildBook };
if (require.main === module) {
  try {
    if (process.argv.length !== 3)
      throw Error("Usage: node scripts/build-book.cjs <book-directory>");
    console.log(JSON.stringify(buildBook(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
