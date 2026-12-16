# Authoring with AI

1. Use the chapter structure and verified chess positions from an authorized source. Record source locations before drafting.
2. Copy the example source directory and assign stable IDs. Select components from the catalog. Draft one lesson file at a time.
3. Replay each continuation and check every explanation against the board. Give distinct attributions to game moves, recommendations and engine alternatives.
4. Build the package, run the checker and import it in Library. Try each lesson on a desktop and phone.
5. Keep the editable source directory and publish the compiled JSON if you have permission to share the material.

## Generate a draft from Marker Markdown

Open **Tools → Build a book from Markdown**. Enter a title, author, unique book ID and category, then select a Markdown file or paste the source. The generator recognizes complete numbered SAN lines and supported variation indices. For a diagram, supply the position manually as a complete FEN, followed by an optional SAN continuation prefixed with Line:. Put both lines directly in the Markdown outside a code fence. Diagram images generate warnings for review. Marker page indices start at zero and appear as one-based source pages in the lessons.

The preview replays each accepted continuation and shows extraction warnings. When a line contains moves, the generator adds a recall exercise using its final move. Check whether the line and learner’s side are appropriate for the intended lesson. Generated explanations describe board facts.

Open **Write a note with your AI assistant** inside the preview. The prompt contains the selected lesson’s ID, FEN and canonical moves. Copy it into the AI assistant of your choice, then paste its JSON response into the studio. Apply the note and review it. Imported notes add an attributed AI teaching block to the selected lesson. Export a draft archive or open it in your local Library.

Run the same extraction without the browser if you already have source Markdown.

    node scripts/draft-book.cjs sdk/examples/marker-draft.md sdk/examples/marker-draft-metadata.json --archive > marker-study.forked
    node scripts/check.cjs marker-study.forked

Omit --archive for JSON. Extraction warnings go to stderr, so redirection writes just the draft. Review warnings and compare the result with the original source before distributing. Verify AI commentary separately.
