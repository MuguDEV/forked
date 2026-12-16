# Forked · Caruana’s Ruy Lopez

[Phased development plan and browser tests](docs/roadmap.md)

Extract the full ZIP, keep the folders together and open index.html in a current desktop browser. No account or network connection is needed. If your browser limits file storage or scripts, serve the folder with a static web server. For example, from this folder run python3 -m http.server 3000 --bind 127.0.0.1 and open http://127.0.0.1:3000.

## Study

Choose Strategy, Endgame or Tactics on Home or Train to work through six interactive exercises. Choose a plan or play directly on the board. After solving, use the arrows to replay the line. Solved exercises are tracked separately from opening practice. See [exercise authoring](docs/packages.md#strategy-endgame-and-tactics-exercises).

Home previews the first position or your last study move. Select the board to resume. Open [Library](https://mugudev.github.io/forked/#/library) to browse your courses or [Train](https://mugudev.github.io/forked/#/train) to practice a new line or retry a scheduled position. Review times use the device clock.

This edition ships with a single course adapted from Fabiano Caruana’s Ruy Lopez (New In Chess, 2021). Its 95 training lines follow the variation index. The notes are independent explanations. Master games includes one complete game and two excerpts. Open View checks → Reviewed moves for all ten depth-12 findings. Each includes a source page, a teaching note and a depth-19 comparison. Four swings remained at least 0.80 pawns, two opening traps and two moves played by Giri. All original moves are preserved.

Choose a chapter, resume study or start practice. Move pieces by clicking or dragging. Use the arrow keys to step through the moves, V for variations and the speed button to change the animation and autoplay pace. The interface respects reduced motion. Save a position and reopen it from Saved positions. Use the book icon again to remove it.

Practice plays the opponent's replies. Review schedules practice, Journal records missed moves and hints, and Analyze compares a legal candidate with the selected line. Analysis uses Stockfish 17.1 Lite at depth 13.

## Guided board walkthroughs

Replay boards can highlight squares, draw arrows and explain a move as you step through the line. Try the first Anti-Marshall line in the lesson edition. Authors can add walkthrough steps with **Edit walkthrough** in the visual editor.

## Ruy Lopez lesson edition

Choose **Read lessons** on Home or on the Library card. The lesson edition includes 18 chapter introductions, all 95 repertoire lines with move notes, three annotated games and six exercises. Existing completed repertoire lines appear completed in the lesson edition. **Repertoire board** returns to the existing Study, Practice and review tools and their saved position.

Export the lesson edition from its reader or build it from the bundled data.

    node scripts/migrate-ruy-lopez.cjs --archive > ruy-lopez.forked

Both readers use the same bundled book identity.

## Large libraries

Library displays 24 covers at a time. Search and filters cover the full installed collection. Repertoire shares replayed move transitions, indexes in small batches and expands matched sources 24 at a time.

When a successful import grows the package collection past roughly 750,000 JSON characters, the app copies installed books into IndexedDB and switches the library pointer. Later updates write the changed book and retain a backup there. Progress stays in its existing browser storage. Browser quota still applies, and the current collection is read into memory when opening Forked. Export copies before clearing site data or moving to another browser.

## Book packages

For books organized around concepts, game replay, diagrams and exercises, use the [Forked book SDK](sdk/README.md). It includes a split-file example, a compiler and the declarative lesson contract. Import the compiled .forked archive or JSON from Library. The layout reader can export the book as a .forked archive.

Use Tools → Export book package (JSON) to save a versioned course with its cover style, introduction, lessons, source references and current verification summary. [Updating courses and preserving progress](docs/packages.md) covers the command line and browser workflow.

## Daily training

Open [Train](https://mugudev.github.io/forked/#/train) and choose up to 3, 5 or 10 positions. Each prompt asks for one move from the course or recorded game. Due reviews come first, followed by journal entries, saved positions and fresh practice. The queue uses the course side, skips duplicate boards and avoids positions already answered today until due. A bookmark at the end of a line tests the last move by your side.

Answering schedules one review. Clean answers advance through 1, 3, 7, 14, 30 and 60 days. A wrong legal move or hint makes the attempt assisted even after Restart. Solve it to schedule a retry in ten minutes. Skip leaves the review date unchanged. One move does not complete a whole practice line. Game bookmarks use a separate daily schedule.

Close the board and resume later in the same browser. Each summary links back to the exact position. First-try accuracy excludes skips. A day counts toward your streak when you answer at least one prompt, using the local calendar. Course exports exclude this history.

## My repertoire

Open [Repertoire](https://mugudev.github.io/forked/#/repertoire) to explore saved boards and compare continuations across installed books. Enter moves like `1.e4 e5 2.Nf3 Nc6 3.Bb5` or paste a four- or six-field FEN. The board starts at your first available bookmark or the first course position. Matching ignores move counters and distinguishes side to move, castling and legal en passant rights. Opening lines and game moves are grouped by continuation. Exercise starting diagrams have their own group.

Select a move to advance or expand its sources to open the original lesson. Choose **+ Path** beside a source to add that exact position to the selected learning path. In Learning paths, create another path, move a step up, mark it done or continue to the first unfinished step. Completion is manual and independent of practice scheduling. Paths and theme preferences stay in this browser. Use the moon or sun in the main header to switch themes.

## Tools

Open book editor lets you assemble and revise layout books visually. See the [editor guide](sdk/docs/BOOK_EDITOR.md).

Build a book from Markdown generates a layout-book draft from Marker Markdown, numbered moves and explicit FENs. Preview the boards, add a reviewed AI teaching note and export a .forked archive. See the [generation guide](sdk/docs/AI_GENERATION_GUIDE.md).

Tools contains course creation, imports, JSON export and downloadable PGN. Only your own explicit imports or creations add books. Each book requires its own title and ID. Use Library to switch books or search by author, title, playing side and progress. Study progress, personal courses, bookmarks and mistakes are kept locally by this browser. Exported JSON backs up the course only. Moving the folder or changing browsers can hide previous progress.

Read AUTHORING.md for supported source formats and review limits. Source material and dependencies are credited in Sources & licenses. See LICENSES.txt for license terms.

## Files

- index.html and styles/ provide the book overview, reader and dialogs.
- app/ separates course validation, navigation, board interaction, animation, sound, practice, lessons, games, tree, analysis, extraction, generation and verification. The classic scripts share a page scope to run from disk.
- books/ contains the Ruy Lopez lessons, extracted index reference and cached engine scores. ruy-lopez-report.json contains the initial audit.
- vendor/ and engine/ contain local dependencies. PDF.js and Stockfish are loaded on demand.

## Contributor quick start

[Open Forked](https://mugudev.github.io/forked/) · [Course creation](AUTHORING.md) · [Marker, AI and Stockfish workflow](docs/workflow.md)

Node 20+ is sufficient for the test tools. No npm installation is required.

```sh
node --test tests/*.test.cjs
node scripts/check.cjs
node scripts/check.cjs course.json reference.md
```

The check command uses cached engine results for repertoire books. For layout books it reports structural checks, source coverage and the work awaiting Stockfish or editorial review. In both formats, the command does not run a new engine search. Exit 0 means no open automated flags, 1 indicates invalid data or execution error, 2 indicates incomplete source coverage or source warnings, and 3 indicates pending engine work or review flags. The included repertoire returns 0. Reviewed findings remain in the exported report. Use View checks in the browser to run new analysis.

The browser accepts forked-1 JSON and migrates legacy tempo-1 course files on import. It reads Marker-style Markdown locally. See the workflow for extraction limitations. Content is stored per browser origin, so local progress is not transferred automatically to Pages.

## Hosting

GitHub Pages serves the root of the Main branch. The .nojekyll file preserves the static assets. Keep secrets, PDFs and raw Markdown out of this public tree. The app loads PDF.js and Stockfish on demand. Source and dependency licenses are linked in the app and LICENSES.txt.

### First-time Pages setup

After pushing the site, a repository administrator can open [Pages settings](https://github.com/MuguDEV/forked/settings/pages), choose **Deploy from a branch**, select **Main** and **/ (root)**, then save. Alternatively run `node scripts/pages.cjs --enable` from a computer signed into GitHub CLI with Pages administration permission. The script targets MuguDEV/forked only and leaves existing configurations unchanged. Run it without the flag to inspect status.
