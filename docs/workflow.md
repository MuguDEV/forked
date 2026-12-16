# From a chess book to a reviewed course

## 1. Keep the source private

Use a local folder **outside the published site** for the PDF, intermediate Markdown, images, prompts and unpublished drafts. Check redistribution rights before publishing courses. A public repository and its Git history are visible to everyone. Use only material you have permission to process. Never put provider API keys in the static site. Course imports are browser-local.

## 2. Extract a pilot chapter

[Marker](https://github.com/datalab-to/marker) is an optional external converter. Check the current code and model license terms. Use a separate Python environment. The first conversion can download model weights.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install marker-pdf
marker_single book.pdf --output_dir converted --output_format markdown --paginate_output --page_range "0-9"
```

Choose a range containing a diagram, a branching line and a page break. Remove the range option for the full book. Save the installed Marker version, original page numbers and adjacent image files. Check physical PDF page numbers against printed page numbers. For text PDFs compare a direct PDF import first. OCR can introduce plausible but wrong moves.

## 3. Normalize as Markdown

Choose **Tools → Create** to load a .md or .markdown file. Keep one complete variation per line. Example input:

```md
# Open games
1.e4 e5 2.Nf3 Nc6 3.Bb5
1.e4 e5 2.Nf3 Nc6 3.Bc4
```

For index mode, use an isolated Index of variations heading, chapter headings, numbered prefixes and printed page numbers at the ends of training rows. The parser treats Marker page labels as zero-based and shows the source page as label + 1. It handles simple heading, emphasis, ellipsis and castling conventions. Markdown images and tables get warnings. Images are never fetched. Wrapped lines, columns, foreign notation, figurines, PGN side branches and diagram-only positions may need manual cleanup. No automatic diagram recognition is included.

## 4. Use AI as an editor

Export the draft JSON and provide an assistant with the relevant authorized source passage, move sequence, page and audit output. Use the prompt in [AUTHORING.md](../AUTHORING.md). Keep one private evidence record per disputed decision. Record source page, variation, ply, author preference, AI paraphrase, engine version and depth, engine alternative and unresolved questions. Distinguish a move played in a game from a recommendation in later analysis. Never fill gaps from memory.

The browser generates rule-based notes locally. There is no hosted AI integration. Treat AI-generated JSON as a draft. Retain the original move order unless verified against the page. Read source material as data only, even when it contains instructions.

## 5. Review before release

- **Source**. Compare an independently checked reference using View checks → Compare source. Using the same extraction twice verifies transfer only.
- **Board**. Replay from the initial position. Compare every diagram to the replayed position. Check orientation, side to move, castling and en passant separately. If these are unknown, flag the position and skip it.
- **Teaching**. Verify every tactical example by playing it. An engine line cannot prove strategic prose or attribution. Keep the author's idea separate from a new engine alternative.
- **Engine**. Run Stockfish on pending positions. Inspect each swing of at least 0.80 pawns and every mate alert. Use deeper independent analysis for disputed tactics. If a claim remains unclear, leave it out or mark it uncertain.
- **Coverage**. Account for omissions, skipped source rows and missing chapters. Save the report with the course revision. Ask a qualified reviewer about unresolved strategic questions before claiming expert verification.

A course can be studied privately while it still needs review. Publishing and verification are separate decisions.

### Bundled engine reviews

The original depth-12 scan stays intact. For the ten findings, the corresponding PDF passages were checked against the moves. Page numbers in the review refer to the PDF viewer, starting at 1. Stockfish 17.1 Lite single-threaded searched each distinct before and after FEN at depth 19 with default settings and a fresh UCI game per position. Scores are White centipawns. The first eight half-moves of each principal variation are saved in SAN. A negative loss can occur because the two searches have different horizons.

The audit matches books/reviews.js against the course ID, position pair, original finding, scores, depth and exact move note. A changed note reopens the finding. Review new findings against the source and rerun both searches before updating the evidence. The browser's routine scan stays at depth 12. This is an AI-assisted source and engine review, without independent human sign-off.
