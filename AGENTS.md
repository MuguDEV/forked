# Forked contributor guide

Read README.md, AUTHORING.md and docs/workflow.md before editing content. This is a static browser app. Keep relative paths for the /forked/ Pages deployment and direct file use. Do not add secrets, raw source books, unreviewed model output or personal browser data to Git.

Preserve one course per book and stable chapter/line order. Progress is keyed by those indices. Never execute uploaded course code. Use the JSON validator for imports. Preserve author/AI/engine distinctions. Record disagreements without replacing the author's choice silently.

Run node --test tests/*.test.cjs and node scripts/check.cjs. Check the exit codes in README.md. Smoke-test the overview, study board, practice, Markdown import and analysis in a browser. Update docs when behavior changes. Never remove a flagged line just to pass a check.
