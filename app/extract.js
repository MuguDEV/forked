async function pdfPages(file, status) {
  if (!window.PDFjs) await loadPart("vendor/pdf.js");
  if (!window.pdfjsWorker) await loadPart("vendor/worker.js");
  const doc = await PDFjs.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  }).promise;
  let pages = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      if (i % 8 === 1) {
        status("Reading page " + i + " of " + doc.numPages);
        await new Promise((r) => setTimeout(r, 0));
      }
      let p = await doc.getPage(i),
        text = await p.getTextContent();
      pages.push(
        text.items.map((x) => x.str + (x.hasEOL ? "\n" : "")).join(""),
      );
      p.cleanup();
    }
  } finally {
    await doc.destroy();
  }
  ensure(
    pages.some((x) => x.trim()),
    "No text layer found. Apply OCR before importing this scan.",
  );
  return pages;
}
function extract(pages) {
  const rows = [],
    issues = [],
    normal = [],
    chapters = new Set();
  const first = pages.findIndex((x) =>
    /^index of (variations|openings)\s*$/im.test(x),
  );
  let name = "Main lines",
    path = [],
    seen = new Set(),
    candidates = 0;
  let contents = pages.find((x) => /^contents\s*$/im.test(x));
  const chapterCount = contents
    ? new Set([...contents.matchAll(/^chapter (\d+)\b/gim)].map((m) => m[1]))
        .size
    : 0;
  outer: for (let page = Math.max(0, first); page < pages.length; page++) {
    for (const [lineIndex, lineText] of pages[page].split(/\r?\n/).entries()) {
      const raw = lineText.trim();
      if (first >= 0 && /^(index of names|table of contents)$/i.test(raw))
        break outer;
      if (!raw || /^\d+$/.test(raw) || /^index of/i.test(raw)) continue;
      if (!/^\d+\./.test(raw)) {
        if (first >= 0 || /^(#|chapter \d+)/i.test(raw))
          name = raw.split(":")[0].replace(/^#+\s*| set-up$/g, "");
        continue;
      }
      let m = raw.match(/^(\d+)(\.+)/),
        start = 2 * (+m[1] - 1) + Number(m[2].length >= 3);
      let ref = raw.match(/\s+(\d+)$/)?.[1];
      if (first < 0 && start !== 0) {
        issues.push({
          page: page + 1,
          raw,
          reason: "Partial line without index context",
        });
        continue;
      }
      let clean = raw
        .replace(/\s+\d+$/, "")
        .replace(/\d+\.+/g, " ")
        .replace(/0-0-0/g, "O-O-O")
        .replace(/0-0/g, "O-O")
        .replace(/[!?]/g, "")
        .replace(/\s+(1-0|0-1|1\/2-1\/2|\*)$/, "")
        .trim();
      let tokens = clean.replaceAll("/ ", "/").split(/\s+/),
        ends = tokens.pop().split("/");
      for (let last of ends) {
        let ply = start;
        try {
          if (start > path.length) throw Error("Missing parent line");
          const board = new Chess(),
            line = path.slice(0, start).concat(tokens, last);
          let edits = [];
          for (let move of line) {
            let san = board.move(move).san;
            if (san !== move) edits.push(move + " → " + san);
            ply++;
          }
          path = board.history();
          if (first >= 0 && !ref) continue;
          candidates++;
          const key = name + " " + path.join(" ");
          if (seen.has(key)) {
            issues.push({ page: page + 1, raw, reason: "Duplicate" });
            continue;
          }
          seen.add(key);
          chapters.add(name);
          if (edits.length) normal.push({ page: page + 1, raw, edits });
          rows.push({
            name,
            moves: path,
            page: ref,
            sourcePage: page + 1,
            lineIndex,
            raw,
          });
        } catch (e) {
          issues.push({
            page: page + 1,
            raw,
            reason: e.message + " at ply " + (ply + 1),
          });
          path = [];
        }
      }
    }
  }
  return {
    scope: first < 0 ? "Standalone numbered lines" : "Variation index",
    chapterCount,
    chapters: [...chapters],
    rows,
    normal,
    issues,
    pages: pages.length,
    candidates,
  };
}
