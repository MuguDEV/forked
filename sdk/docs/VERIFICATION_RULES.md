# Verification

The compiler and importer share structural validation. They check component names and fields, required content, IDs, diagram references, legal replay and exercise answers. Run the CLI checker on the compiled package before import.

Replay legality establishes that the moves can be played from the supplied FEN. Check source fidelity, teaching claims and tactical outcomes separately. Maintain that evidence alongside the editable book files. An engine suggestion needs the engine version, search settings and analysis position. Use a tablebase where available for exact endgame outcomes.

## Layout books

Use **Verify book** in the draft studio or **Verify** in the installed reader. The report checks the package again and counts diagram replays, legal moves and linked exercises. Compare an independently checked Markdown reference to find unmatched boards and unused source rows. Each reference row can match once. Comparison checks piece placement, side to move, castling and legal en passant rights, plus the move sequence. The draft extraction is available for a transfer check. It carries the same extraction assumptions as the draft.

Run Stockfish to compare the first move of each exercise. Each batch analyzes up to 24 pending positions with Stockfish 17.1 Lite at depth 12. The report includes depth, FENs, scores and suggested alternatives. Engine scores are estimates. A score swing of at least 0.80 pawns with a different suggested move generates a finding. Multi-move best play, engine uniqueness, strategic teaching and historical attribution still need review.

Open a finding’s lesson to inspect it. Mark editorial items reviewed in the report and save the JSON as evidence. Those decisions persist while working on the same book on the current page. Save the report before reloading. Source mismatches and engine findings remain separate. Local installation and draft export are available for continued editing.

Run the shared checks from the command line by supplying an optional reference Markdown file.

    node scripts/check.cjs marker-study.forked reference.md

Exit 2 indicates source differences or extraction warnings. Exit 3 indicates missing reference evidence, engine work or editorial review. The browser runs the engine and records review decisions. The CLI produces a fresh report for the files supplied.
