# Forked 3 book packages

A book has ordered sections and lessons. Import a .forked ZIP archive or the equivalent JSON document from Library. Authors can maintain separate JSON files and build either distribution format with the supplied compiler. Omit --archive for JSON.

```sh
node scripts/build-book.cjs sdk/examples/endgame --archive > promotion-workshop.forked
node scripts/check.cjs promotion-workshop.forked
```

Use the [example source directory](../examples/endgame) as a template.

| Field | Value |
|---|---|
| format | `forked-3` |
| id | Unique lowercase ID up to 64 characters, using digits and hyphens as needed |
| title, author, introduction | Plain text |
| category | opening, strategy, endgame, tactics, games, calculation, fundamentals or mixed |
| revision | Positive integer |
| cover | Object with tone 0–3 |
| positions | List of objects with id and FEN |
| sections | Ordered list of objects with id, title and lessons |
| exercises | Optional list of existing Forked exercises |

Each lesson has id, title, layout and blocks. Section and lesson IDs share a namespace. Position and exercise IDs each have their own namespace. For updates, keep the book ID, title and author, increment revision, and preserve IDs of unchanged lessons. Give substantively revised lessons new IDs when they should be studied again.

The source directory uses manifest.json, navigation.json, positions.json, optional exercises.json and one layouts/<lesson-id>.json per lesson. Navigation references filenames by ID. A .forked archive distributes those same files at the ZIP root and in layouts/. The browser can export installed layout books back into this format. Archives accept up to 3 MB compressed, 4 MB of JSON data and 2,048 files. Book archives currently contain JSON content and cover tone metadata.
