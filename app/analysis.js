function engine() {
  if (!engineURL) {
    let wasm = URL.createObjectURL(
      new Blob(
        [Uint8Array.from(atob(window.sfBytes), (x) => x.charCodeAt(0))],
        { type: "application/wasm" },
      ),
    );
    engineURL =
      URL.createObjectURL(
        new Blob([window.sfSource], { type: "application/javascript" }),
      ) +
      "#" +
      encodeURIComponent(wasm);
  }
  return new Worker(engineURL);
}
async function analysis(tried = "") {
  if (!window.sfBytes || !window.sfSource) {
    panel("Stockfish", "<p>Loading the offline engine…</p>");
    try {
      await Promise.all(
        ["engine/network.js", "engine/stockfish.js"].map(loadPart),
      );
    } catch {
      get("content").textContent =
        "Extract the engine folder next to index.html.";
      return;
    }
    if (!popup().open) return;
  }

  let fen = game.fen(),
    ms = moves.slice(0, n);
  let legal = game.moves(),
    book = moves[n];
  if (!legal.includes(tried)) tried = "";
  panel(
    "Stockfish 17.1 Lite",
    '<label>LOCAL ANALYSIS · DEPTH 13</label><p>Scores are in pawns from White’s perspective. Positive values favor White. Short searches can change at greater depth.</p><div class=row><select id=trymove aria-label="Candidate move"><option value="">Compare another move</option>' +
      legal
        .map(
          (m) =>
            "<option " +
            (m === tried ? "selected" : "") +
            ">" +
            m +
            "</option>",
        )
        .join("") +
      '</select><button id=run>Analyze</button></div><div id=eval></div><small id=status>Starting engine…</small><p><small>Stockfish.js 17.1.0 · GPLv3 · <a href="https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f" target="_blank" rel="noopener">Source code</a></small></p>',
  );
  $("run").onclick = () => analysis($("trymove").value);
  if (book && !master) {
    let help = document.createElement("p");
    help.textContent =
      "Repertoire · " +
      book +
      " — " +
      (data[c].lines[l].notes?.[n] || plans[c]);
    $("eval").after(help);
  }
  worker?.terminate();
  let jobs = [["Best play", ""]];
  if (book) jobs.push([master ? "Game move" : "Selected line", book]);
  if (tried && tried !== book) jobs.push(["Your move", tried]);
  let w = (worker = engine()),
    pos,
    job,
    cell,
    score,
    best,
    depth;
  w.onerror = () => {
    $("status").textContent =
      "Engine unavailable. Open the downloaded HTML in a current browser.";
  };
  function next() {
    job = jobs.shift();
    if (!job) {
      $("status").textContent = "Search complete.";
      w.terminate();
      return;
    }
    pos = new Chess(fen);
    if (job[1]) pos.move(job[1]);
    cell = document.createElement("div");
    cell.className = "log";
    $("eval").append(cell);
    score = null;
    depth = 0;
    if (pos.isGameOver()) {
      cell.textContent =
        job[0] +
        " · " +
        job[1] +
        (pos.isCheckmate() ? " · Checkmate" : " · Draw");
      next();
      return;
    }
    w.postMessage("position fen " + pos.fen());
    w.postMessage("go depth 13");
  }
  w.onmessage = ({ data: s }) => {
    if (w !== worker || !popup().open) return;
    if (s === "uciok") {
      w.postMessage("isready");
      return;
    }
    if (s === "readyok") {
      next();
      return;
    }
    let hit = s.match(/info depth (\d+).* score (cp|mate) (-?\d+).* pv (.+)/);
    if (hit && job) {
      depth = +hit[1];
      score =
        (pos.turn() === "w" ? 1 : -1) *
        Number(hit[3]) *
        (hit[2] === "cp" ? 0.01 : 100);
      let g = new Chess(pos.fen()),
        line = job[1] ? [job[1]] : [];
      for (let u of hit[4].trim().split(" ").slice(0, 7)) {
        try {
          line.push(
            g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
              .san,
          );
        } catch {
          break;
        }
      }
      let val =
        hit[2] === "mate"
          ? (score > 0 ? "White" : "Black") + " mates in " + Math.abs(hit[3])
          : (score > 0 ? "+" : "") + score.toFixed(2);
      cell.innerHTML =
        "<label>" +
        job[0] +
        " · " +
        val +
        "</label><p>" +
        line
          .map((m, i) =>
            i % 2 === n % 2
              ? Math.floor((n + i) / 2) + 1 + "." + m
              : i === 0
                ? Math.ceil(n / 2) + "…" + m
                : m,
          )
          .join(" ") +
        "</p>";
      if (job[1] && line[1]) {
        let t = new Chess(pos.fen()),
          reply = t.move(line[1]);
        let name = {
          q: "queen",
          r: "rook",
          p: "pawn",
          b: "bishop",
          n: "knight",
          k: "king",
        };
        let hits = t
          .board()
          .flat()
          .filter(
            (p) =>
              p &&
              p.color === t.turn() &&
              p.type !== "p" &&
              t.attackers(p.square, reply.color).includes(reply.to),
          )
          .map((p) => "the " + name[p.type] + " on " + p.square);
        cell.dataset.reply =
          "After " +
          job[1] +
          ", examine " +
          reply.san +
          (reply.captured ? " taking the " + name[reply.captured] : "") +
          (t.inCheck()
            ? " with check"
            : hits.length
              ? " attacking " + hits.join(" and ")
              : "") +
          "." +
          (line[2] ? " The engine continues with " + line[2] + "." : "");
      }
      $("status").textContent = "Searching depth " + depth + "…";
    }
    if (s.startsWith("bestmove") && job) {
      if (job[1] && cell.dataset.reply) {
        cell.innerHTML += "<p>" + cell.dataset.reply + "</p>";
      }
      if (!job[1]) best = score;
      else if (score != null && best != null) {
        let loss = (best - score) * (n % 2 ? -1 : 1);
        cell.innerHTML +=
          "<small>" +
          (loss < 0.25
            ? "Close to the engine choice at this depth."
            : loss > 50
              ? "Compare the forced mating lines."
              : "About " +
                loss.toFixed(2) +
                " pawns below best play for " +
                (n % 2 ? "Black" : "White") +
                ". Check the first reply above.") +
          "</small>";
      }
      next();
    }
  };
  w.postMessage("uci");
}
