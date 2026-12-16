// Build the bundled lesson edition from the authoritative repertoire data.
const { catalog, migrateRuyLayout, encodeBookArchive } = require("./check.cjs");
const book = migrateRuyLayout(catalog.find((item) => item.id === "ruy-lopez"));
if (process.argv.includes("--archive"))
  process.stdout.write(encodeBookArchive(book));
else console.log(JSON.stringify(book, null, 2));
