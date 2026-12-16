// Compile source notation into a draft. Write extraction warnings to stderr.
const fs = require("node:fs");
const { createLayoutDraft, encodeBookArchive } = require("./check.cjs");
const [source, metadataFile, option] = process.argv.slice(2);
try {
  if (
    !source ||
    !metadataFile ||
    (option && option !== "--archive") ||
    process.argv.length > 5
  )
    throw Error(
      "Usage: node scripts/draft-book.cjs <source.md> <metadata.json> [--archive]",
    );
  const metadata = JSON.parse(fs.readFileSync(metadataFile, "utf8"));
  const bookFields = new Set(["id", "title", "author", "category"]);
  if (Object.keys(metadata).some((field) => !bookFields.has(field)))
    throw Error("Metadata accepts id, title, author and category.");
  const { book, issues, normal } = createLayoutDraft(
    fs.readFileSync(source, "utf8"),
    metadata,
  );
  for (const finding of issues)
    console.error(
      "Page " + finding.page + " · " + finding.reason + " · " + finding.raw,
    );
  for (const finding of normal)
    console.error(
      "Normalized notation · Page " +
        finding.page +
        " · " +
        finding.edits.join(", "),
    );
  if (option) process.stdout.write(encodeBookArchive(book));
  else console.log(JSON.stringify(book, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
