# Migration

The current Ruy Lopez and imported repertoire books open in the established reader. The declarative reader is available for forked-3 books with sections. For an experimental conversion, use a separate local ID and map each original topic to a section, with a named position and replay board for each line you convert.

Revisions of an installed forked-3 book preserve completion and resume by stable lesson ID. Library counts only current lessons. Book packages export without personal progress. Cross-format progress migration belongs to the later repertoire migration.


## Bundled Ruy Lopez edition

The bundled book exposes a layout edition under Read lessons and the existing repertoire board at the original book link. Both use the same book ID. The migration builds from the existing chapters, move notes, game notes and exercises each time the layout edition is needed. Repertoire practice completion carries over by line ID. Manually completing a lesson does not award repertoire practice credit. The original board continues to use its saved position, bookmarks and spaced reviews.

Build the same portable layout edition with node scripts/migrate-ruy-lopez.cjs --archive. The included runtime also recognizes per-move notes on replay boards. An optional notes array aligns one-to-one with SAN moves. Use an empty string for a move without a note.
