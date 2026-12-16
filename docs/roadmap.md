# Forked development plan

Keep Caruana’s Ruy Lopez as the only public course throughout these phases. Preserve its cover, saved progress, direct links and offline study. Each phase should ship and pass its checks before the next begins.

## 1. Stabilize the reader

Keep the board and notation in place as the position changes. Animate a single move, finish interrupted transitions immediately and skip animation during keyboard repeats and long jumps. Keep hints aligned after a board flip. Count a hint once per turn.

Run the following from the repository root with the site served on port 3000. Playwright is a development dependency only.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node --test tests/*.test.cjs
node tests/reader.browser.cjs
node tests/home.browser.cjs
node tests/packages.browser.cjs
node tests/exercises.browser.cjs
node tests/repertoire.browser.cjs
node tests/daily.browser.cjs
node tests/book-layout.browser.cjs
node tests/layout-studio.browser.cjs
node tests/book-editor.browser.cjs
node tests/migration-library.browser.cjs
node scripts/check.cjs
```

Set FORKED_URL to test a deployment and CHROMIUM to use an installed browser. The course checker reports editorial review separately from browser failures. Investigate every flagged position before claiming engine approval.

## 2. Home and Library

Home, Library and the scheduled review list in Train are implemented. The library currently supports title, author, side and progress. Topic, difficulty and ECO filters await structured metadata.

Start Home with the real cover, a resume button showing the saved chapter and line, and reviews due today. Show Start studying on a fresh device. Add Home, Library, Train, My Repertoire and Tools as their pages become usable. Read library entries from course metadata. Add title and author search, then filters for side, topic, difficulty, ECO and progress as the collection grows.

Check fresh, returning and completed states on mobile and desktop. Resume must restore the exact position. Hide empty sections and keep unavailable titles out of the collection.

## 3. Independent book packages

Implemented in [forked-2](packages.md). Imported courses support additive updates and reordering. The bundled course retains its original order and storage keys.

Version the course format. Give books, chapters and lines stable IDs. Package the cover, introduction, lesson data, source references and verification report together. Migrate index-based progress with a backup and explicit mapping.

Test with a temporary local fixture. Reordering lines must preserve bookmarks and reviews. Reject duplicate IDs and incompatible versions before changing saved data.

## 4. Connect daily practice

Train now combines due positions, journal mistakes, bookmarks and fresh moves in short daily sessions. Each prompt shows why it was selected. The session summary links to its source positions. See [daily training](../README.md#daily-training) for scheduling and scoring.

Test hints, retries, skipped positions, date changes and reloads. One attempt must produce one review result.

## 5. Build a private authoring workspace

Phases 5A and 5B establish the [book model, compiler and renderer](../sdk/README.md). The first release supports named positions, flexible lesson layouts, book navigation, quizzes, replay and existing exercises. Phase 5C adds shareable lesson URLs, browser history navigation, and collapsible contents on narrow screens. Phase 5D adds piece, square and arrow exercises. Phase 5E adds .forked ZIP import, export and command-line builds. Phase 5F adds Markdown draft generation, board previews and a reviewed AI note workflow. Phase 5G adds package verification reports with source comparison, exercise checks in Stockfish and editorial findings. Phase 5H adds a visual editor for arranging lessons, editing resources and exporting revisions. Phase 5I adds the bundled Ruy Lopez lesson edition alongside its repertoire reader. Phase 5J moves larger collections to IndexedDB and bounds the initial render and indexing work.

Follow the [course workflow](workflow.md). Import Marker Markdown with page boundaries and diagram references. Display source, generated explanation and board together. Separate author recommendations, AI teaching notes and Stockfish alternatives. Record engine settings and review decisions.

Block publication on illegal lines, unresolved source mismatches, missing rights or unreviewed claims. Keep source documents private. Test OCR errors, nested variations and ambiguous diagrams.

## 6. Expand lesson types

Home and Train offer six exercises across strategy, endgames and tactics. Each starts from a diagram with feedback, hints, replay and local completion tracking. Master games remain available on Home.

## 7. Connect positions across books

My Repertoire connects saved positions, move and FEN search, source comparisons and ordered learning paths. Each path step stores the book ID, line, game or exercise ID and ply. Light and dark themes apply across the shelf and reader.

Verify that equivalent positions link correctly, different castling rights stay separate and every result opens the original lesson.
