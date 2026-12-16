# Components

| component | Fields | Behavior |
|---|---|---|
| text | text, optional heading, role and source | Displays plain paragraphs and attribution |
| chessboard | position, moves | Displays a position and steps through its SAN continuation |
| quiz | question, choices, answer, feedback | Presents two to six answers and feedback. The correct answer is a zero-based index. |
| exercise | exercise, label | Opens an existing strategy, endgame or tactics exercise by ID |

Use the chessboard with an empty moves array for a static diagram. An annotated game can combine board replay with text. Use multiple boards for comparisons. Square selection, engine opponents and timed tests need additional registered components.

Allowed text roles are author-recommendation, game-move, ai-explanation, engine-analysis and original.
