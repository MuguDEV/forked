const results = { ...baseline };
function compareSource(b, source) {
  if (!source) return null;
  const key = (x) => x.moves.join(" ") + " / " + (x.page || "");
  let found = 0,
    missing = [],
    extra = [],
    pool = source.rows.slice();
  for (let ch of b.chapters)
    for (let line of ch.lines) {
      let i = pool.findIndex((x) => key(x) === key(line) && x.name === ch.name);
      if (i >= 0) {
        pool.splice(i, 1);
        found++;
      } else extra.push(ch.name + " · " + key(line));
    }
  missing = pool.map((x) => x.name + " · " + key(x));
  return {
    scope: source.scope,
    found,
    expected: source.rows.length,
    chapterCount: source.chapterCount,
    missing,
    extra,
    issues: source.issues,
    normal: source.normal,
  };
}
function audit(b, source) {
  const positions = new Set(),
    flags = [],
    reviewed = [],
    claims = [],
    visited = new Set();
  let evidence = [],
    verifiedThreats = [];
  let lines = 0,
    plies = 0,
    notes = 0,
    checked = 0,
    unique = 0;
  const sourceCheck = compareSource(b, source);
  function replay(line, title, isGame = false) {
    let g = new Chess();
    if (!isGame) lines++;
    positions.add(g.fen());
    line.moves.forEach((san, i) => {
      let before = g.fen(),
        move = g.move(san, { strict: true }),
        after = g.fen();
      positions.add(after);
      plies++;
      let where =
        title + " · " + (1 + Math.floor(i / 2)) + (i % 2 ? "…" : ".") + san;
      let text = line.notes?.[i + Number(isGame)] || "";
      if (!isGame && !text) claims.push(where + " · No individual note");
      if (text) {
        notes++;
        const warn = (reason) =>
          claims.push(where + " · " + reason + " — " + text);
        if (/^(White|Black) (moves|captures|castles)/.test(text)) {
          let repeated = describe(g, move);
          if (
            text !== repeated &&
            /From [a-h][1-8] it |no direct defender|covers [a-h][1-8]\. Check/.test(
              text,
            )
          )
            warn("Generated note differs from replay");
        }
        let claimBoard = g,
          actor = move;
        const continuation = text.match(
          /^The book gives ((?:\d+(?:…|\.{1,3})[a-zA-Z0-9+#=-]+\s*)+)\./,
        );
        if (continuation) {
          const temp = new Chess(after);
          try {
            for (const token of continuation[1].trim().split(/\s+/))
              actor = temp.move(token.replace(/^\d+(?:…|\.{1,3})/, ""), {
                strict: true,
              });
            claimBoard = temp;
          } catch {
            warn("Check the legality of the quoted continuation");
            actor = move;
          }
        }
        for (let m of text.matchAll(
          /(?:attacks|targets|pins|protects|defends|hits|chases) (?:the |a )?(?:white |black )?(king|queen|bishop|rook|knight|pawn) on ([a-h][1-8])/gi,
        )) {
          let p = claimBoard.get(m[2]);
          if (!p || names[p.type] !== m[1].toLowerCase())
            warn("Check the piece on " + m[2]);
          else if (!claimBoard.attackers(m[2], actor.color).includes(actor.to))
            warn(
              "Check whether the attack is direct, indirect or hypothetical",
            );
        }
        if (
          /^(?:White |Black )?(?:gives check|checks the king|checkmate\b)/i.test(
            text,
          ) &&
          !g.inCheck()
        )
          warn("No check on this board");
        let threat = text.match(
          /(?:threat is mate|threatens mate) on ([a-h][1-8])/i,
        );
        if (threat && !g.inCheck()) {
          let fen = g.fen().split(" ");
          fen[1] = move.color;
          fen[3] = "-";
          let mate = new Chess(fen.join(" "))
            .moves({ verbose: true })
            .find((x) => x.to === threat[1] && x.san.endsWith("#"));
          if (mate)
            verifiedThreats.push(
              where +
                " · " +
                mate.san +
                " if the opponent makes no defensive change.",
            );
          else
            warn(
              "No immediate mate on the stated square after a hypothetical pass",
            );
        } else if (
          /\b(?:threatens mate|threat is mate|forced mate|winning by force|only winning move)\b/i.test(
            text,
          )
        )
          warn("Forcing claim needs human review");
      }
      const edge = before + " " + san;
      if (visited.has(edge)) return;
      visited.add(edge);
      unique++;
      let a = results[before],
        z = results[after];
      evidence.push({
        where,
        before,
        after,
        move: san,
        depth: a?.[0],
        beforeWhiteCp: a?.[1],
        afterWhiteCp: z?.[1],
        bestLineUci: a?.[2],
      });
      if (a && z) {
        checked++;
        let swing = (a[1] - z[1]) * (i % 2 ? -1 : 1);
        if (swing >= 80) {
          let alt = new Chess(before),
            pv = [];
          for (let u of a[2]) {
            try {
              pv.push(
                alt.move({
                  from: u.slice(0, 2),
                  to: u.slice(2, 4),
                  promotion: u[4],
                }).san,
              );
            } catch {
              break;
            }
          }
          const flag =
            where +
            " · " +
            (swing >= 9000
              ? "Mate score changed"
              : (swing / 100).toFixed(2) + " pawn swing") +
            " · Compare " +
            pv.join(" ");
          const review =
            b.id === "ruy-lopez" &&
            engineReviews.find(
              (r) =>
                r.before === before &&
                r.after === after &&
                r.flag === flag &&
                r.baseline[0] === a[1] &&
                r.baseline[1] === z[1] &&
                a[0] === 12 &&
                z[0] === 12 &&
                r.note === text,
            );
          if (!review) flags.push(flag);
          else {
            const loss = (review.best[0] - review.reply[0]) * (i % 2 ? -1 : 1);
            reviewed.push({ ...review, depth: 19, lossCp: loss });
          }
        }
      }
    });
  }
  b.chapters.forEach((ch) =>
    ch.lines.forEach((l, i) => replay(l, ch.name + " L" + (i + 1))),
  );
  for (let game of b.games || []) replay(game, game.who, true);
  let pending = [...positions].filter((f) => !results[f]);
  return {
    verifiedThreats,
    evidence,
    scoreConvention: "White centipawns. +/-10000 represents a mate score.",
    book: b.title,
    chapters: b.chapters.length,
    lines,
    games: b.games?.length || 0,
    plies,
    sourceCheck,
    notes,
    claims,
    engine: "Stockfish 17.1 Lite depth 12",
    positions: positions.size,
    pending,
    checked,
    unique,
    flags,
    reviewed,
    editorial:
      "Position and wording checks only. Strategic and hypothetical claims require review.",
  };
}
let cancelAudit = null;
async function scan(queue, progress, signal) {
  await Promise.all(
    ["network", "stockfish"]
      .filter((k) => !window[k === "network" ? "sfBytes" : "sfSource"])
      .map((k) => loadPart("engine/" + k + ".js")),
  );
  if (signal?.aborted) return;
  const wasm = URL.createObjectURL(
    new Blob([Uint8Array.from(atob(window.sfBytes), (c) => c.charCodeAt(0))], {
      type: "application/wasm",
    }),
  );
  const js = URL.createObjectURL(
    new Blob([window.sfSource], { type: "application/javascript" }),
  );
  const w = new Worker(js + "#" + encodeURIComponent(wasm));
  let stop;
  try {
    await new Promise((resolve, reject) => {
      let i = 0,
        last,
        fen,
        timer;
      function next() {
        clearTimeout(timer);
        if (i === queue.length) return resolve();
        fen = queue[i];
        last = null;
        progress(i, queue.length);
        timer = setTimeout(
          () =>
            reject(Error("Engine timed out. Retry the remaining positions.")),
          45000,
        );
        w.postMessage("position fen " + fen);
        w.postMessage("go depth 12");
      }
      stop = cancelAudit = () => {
        clearTimeout(timer);
        resolve();
      };
      signal?.addEventListener("abort", stop, { once: true });
      w.onerror = () => {
        clearTimeout(timer);
        reject(Error("Engine could not start. Check the engine folder."));
      };
      w.onmessage = ({ data: s }) => {
        if (s === "uciok") w.postMessage("isready");
        if (s === "readyok") next();
        let m = s.match(/info depth (\d+).* score (cp|mate) (-?\d+).* pv (.+)/);
        if (m)
          last = [
            +m[1],
            (fen.includes(" w ") ? 1 : -1) *
              (m[2] === "cp" ? +m[3] : Math.sign(+m[3]) * 10000),
            m[4].split(" ").slice(0, 4),
          ];
        if (s.startsWith("bestmove")) {
          if (last?.[0] >= 12) results[fen] = last;
          else {
            let g = new Chess(fen);
            if (g.isGameOver())
              results[fen] = [
                0,
                g.isCheckmate() ? (g.turn() === "w" ? -10000 : 10000) : 0,
                [],
              ];
          }
          i++;
          next();
        }
      };
      w.postMessage("uci");
    });
  } finally {
    signal?.removeEventListener("abort", stop);
    cancelAudit = null;
    w.terminate();
    URL.revokeObjectURL(js);
    URL.revokeObjectURL(wasm);
  }
}
