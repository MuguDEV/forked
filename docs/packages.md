# Portable courses

Use **Tools → Export book package (JSON)** to create a standalone course file. Import it through **Library → Import course**. The reader supports the file offline. Only Caruana’s Ruy Lopez ships with Forked. A package with the bundled title or ID cannot replace it.

## Create or update a book

1. Start with the [authoring guide](../AUTHORING.md). New drafts can use forked-1. Legacy tempo-1 and forked-1 courses receive IDs once in their original order. Export the installed course before editing it.
2. Keep the exported forked-2 format and book ID. Increase the positive integer revision for each update. Preserve title, author, practice side and start. Set introduction to plain text. Set cover.tone to 0 for green, 1 for peach, 2 for blue or 3 for gold.
3. Preserve chapter, line and game IDs even if the order changes. Give new items unique IDs across the whole book using 1–64 lowercase letters, digits or hyphens. A game uses lineId to name its parent line. The importer reconstructs its numeric chapter and line indices.
4. Edit lessons or notes and add new lines. Keep every existing line and game with its original moves. Changing or deleting those moves would invalidate saved positions and blocks an update. Revise the reference from an authorized source when coverage changes.
5. Run the checks below. Review open findings. Import the new JSON in the same browser and confirm the revision change. Check the last position, saved games, practice progress and Train schedule.

## Build from the command line

Run from the project root with Node 20 or later. Use a separate output file.

```sh
node scripts/package.cjs draft.json source.md > course.json
node scripts/check.cjs course.json source.md
node scripts/check.cjs course.json
```

Omit source.md to reuse a packaged reference. Run `node scripts/package.cjs --bundled` to print the bundled example. Use the checker exit codes in the [README](../README.md). Building a package alone does not certify readiness.

## Evidence and privacy

The reference carries chapter names, moves, page numbers and a count of unresolved source rows. Matching it checks transfer. Compare a separately checked source for independent verification. The exported verification summary is a snapshot. Live checks ignore submitted scores and decisions and recompute from local evidence. Pending positions require an engine scan. The package does not include the original document, device progress or the engine itself.

## Local updates

Revision 1 uses the original storage keys. On an imported update, Forked maps old chapter and line coordinates through the line ID and game bookmarks through the game ID. It copies completion, last position, marks, due cards and mistake history to revision-specific keys. The prior course, state and coordinate mapping remain under the previous storage prefix with the suffix .backup. The library switches last. If storage fills up during the write, Forked cleans up staged keys and keeps the previous course active.

These backups are browser-local and have no automatic restore interface. Clearing site storage removes them. Close other study tabs before updating. Keep the previous JSON file separately. Bundled releases must preserve their original indices until a bundled migration is provided.

## Strategy, endgame and tactics exercises

Add an optional top-level `exercises` array to a forked-2 package. Each exercise loads its own FEN independently of chapter move order. The side to move becomes the learner and appears at the bottom. Use a unique stable ID, title, source attribution, prompt, final explanation and one hint for each learner turn. For example, this original exercise asks the learner to avoid stalemate.

```json
{
  "id": "rook-promotion",
  "type": "endgame",
  "title": "Leave one square",
  "source": "Original exercise",
  "fen": "8/k1P5/2K5/8/8/8/8/8 w - - 0 1",
  "prompt": "Promote now and keep a winning position.",
  "moves": ["c8=R"],
  "hints": ["Leave a6 available."],
  "explanation": "A queen covers a6 and stalemates Black. A rook leaves Ka6."
}
```

- Use `strategy` for a plan followed by a board exercise. Supply two to six plain-text `options`, a zero-based `correct` index and a same-length `feedback` array explaining each choice.
- Use `tactics` for a forcing sequence. List canonical SAN moves for both players, without move numbers. The app plays the replies automatically.
- Use `endgame` for a technique or conversion goal. State the goal precisely. A promotion prompts the learner to choose a piece.

Use an odd number of half-moves from 1 to 99. End with a learner move. Only the authored continuation earns completion. Other legal moves can also be good. The validator replays each solution for legality. It does not prove uniqueness, strategy or a forced win. The package verification count is separate from repertoire engine coverage. A change to the diagram, choices, correct answer or moves resets completion for that exercise.
