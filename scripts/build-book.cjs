// Assemble a directory of editable JSON files into an importable book.
const fs = require("node:fs");
const path = require("node:path");
const { assembleBook, encodeBookArchive } = require("./check.cjs");
function buildBook(directory) {
  return assembleBook(
    (file) => JSON.parse(fs.readFileSync(path.join(directory, file), "utf8")),
    (file) => fs.existsSync(path.join(directory, file)),
  );
}
module.exports = { buildBook };
if (require.main === module) {
  try {
    const [directory, option] = process.argv.slice(2);
    if (
      !directory ||
      (option !== undefined && option !== "--archive") ||
      process.argv.length > 4
    )
      throw Error(
        "Usage: node scripts/build-book.cjs <book-directory> [--archive]",
      );
    const book = buildBook(directory);
    if (option) process.stdout.write(encodeBookArchive(book));
    else console.log(JSON.stringify(book, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
