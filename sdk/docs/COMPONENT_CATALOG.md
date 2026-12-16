# Components

| component | Fields | Behavior |
|---|---|---|
| text | text, optional heading, role and source | Displays plain paragraphs and attribution |
| chessboard | position, moves | Displays a position and steps through its SAN continuation |
| quiz | question, choices, answer, feedback | Presents two to six answers and feedback. The correct answer is a zero-based index. |
| exercise | exercise, label | Opens an existing strategy, endgame or tactics exercise by ID |

Use the chessboard with an empty moves array for a static diagram. An annotated game can combine board replay with text. Use multiple boards for comparisons. Square selection, engine opponents and timed tests need additional registered components.

Allowed text roles are author-recommendation, game-move, ai-explanation, engine-analysis and original.

## Board tasks

Use `board-task` with position, mode, question, answers, feedback and an optional hint. The position references a named FEN, and answers is an array of accepted selections. For example, `[["b6","b7"]]` accepts those two squares together.

| Mode | Interaction | Answer shape |
|---|---|---|
| squares | Toggle one or more squares | Square list in any order |
| piece | Choose a piece on the diagram | One occupied square |
| arrow | Choose the starting square and destination | Two different squares in order |

List multiple answer arrays to accept alternatives. The task checks authored selections and shows feedback. Use the existing exercise component for sequences of chess moves. Board tasks practice visual recognition and use the existing manual lesson completion button.

## Guided replays

A chessboard block can include a steps array. Each entry uses a unique ply, counted from zero. Ply 0 is the starting diagram, ply 1 is the board after the first SAN move, and so on. A step can show text, up to 12 highlighted squares and up to six arrows. Each arrow is an object with from and to squares, such as c7 and c8. Step text takes precedence over the ordinary move note at that ply when present.

Learners can step with the board controls, use Left and Right while the diagram is focused, or choose a move from the jump menu. The verification report lists walkthrough explanations for editorial review.
