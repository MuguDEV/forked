// Write JSON to stdout so the caller controls the output path.
const fs = require("node:fs");
const api = require("./check.cjs");
const [course, reference] = process.argv.slice(2);
const read = (file) => fs.readFileSync(file, "utf8");
const bundled = !course || course === "--bundled";
const book = bundled ? api.catalog[0] : JSON.parse(read(course));
const source = reference
  ? api.markdownSource(read(reference))
  : bundled
    ? api.originalIndex
    : book.reference;
console.log(JSON.stringify(api.packageBook(book, source), null, 2));
