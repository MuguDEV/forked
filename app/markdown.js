// Parse plain text only. Never render source HTML, fetch links or run document content.
function markdownSource(raw) {
  const pages = [""],
    pageLabels = [1],
    lineMaps = [[]],
    warnings = [];
  let foundMarker = false,
    page = 0,
    heading = "",
    sawIndex = false;
  for (const [i, original] of raw
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .entries()) {
    let text = original.trim();
    const marker = text.match(/^\{(\d+)\}-{8,}$/);
    if (marker) {
      if (foundMarker || pages[page].trim()) {
        pages[++page] = "";
        lineMaps[page] = [];
      }
      foundMarker = true;
      pageLabels[page] = Number(marker[1]) + 1;
      if (heading && !sawIndex) {
        pages[page] += heading + "\n";
        lineMaps[page].push(i);
      }
      continue;
    }
    const warn = (reason) =>
      warnings.push({
        page: pageLabels[page],
        raw: "Markdown line " + (i + 1),
        reason,
      });
    if (/!\[[^\]]*\]|<img\b/i.test(text)) {
      warn(
        "Image reference. Check the original diagram and side to move manually.",
      );
      text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, "").trim();
    }
    if (/^\|/.test(text)) {
      warn("Table row. Convert to a numbered line before importing.");
      continue;
    }
    if (!text || /^(```|~~~|<!--|<)/.test(text)) continue;
    const isTitle = /^#{1,6}\s/.test(text);
    text = text
      .replace(/^#{1,6}\s+/, "")
      .replace(/^[-+*]\s+/, "")
      .replace(/\*\*|__|`/g, "")
      .replace(/\\([.!+#])/g, "$1")
      .replace(/…/g, "...")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (/^index of (variations|openings)$/i.test(text)) sawIndex = true;
    if (isTitle && !sawIndex && !/^(contents|chapter \d+)/i.test(text)) {
      heading = "# " + text;
      text = heading;
    }
    if (/^\d+\.\s+[A-Za-z]{4,}/.test(text)) {
      warn("Ambiguous numbered prose. Confirm the row before using it.");
      continue;
    }
    pages[page] += text + "\n";
    lineMaps[page].push(i);
  }
  const parsed = extract(pages);
  for (const row of parsed.rows) {
    row.sourceLine = lineMaps[row.sourcePage - 1][row.lineIndex] + 1;
    row.sourcePage = pageLabels[row.sourcePage - 1];
  }
  for (const row of [...parsed.issues, ...parsed.normal])
    row.page = pageLabels[row.page - 1];
  parsed.issues.push(...warnings);
  parsed.scope = "Markdown · " + parsed.scope;
  return parsed;
}
