// A daily prompt asks for a single move. Whole-line completion belongs to Practice.
const dailyKey = "forked.daily.v1";
function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function nextReview(previous, assisted, at, now) {
  if (!assisted && previous?.due > now) return previous;
  const level = assisted ? 0 : Math.min((previous?.level || 0) + 1, 6);
  return {
    level,
    at,
    due: now + (level ? [0, 1, 3, 7, 14, 30, 60][level] * 86400000 : 600000),
  };
}
function dailyQueue(books, load, now, limit, gameCards = {}, recent = []) {
  const groups = [[], [], [], [], []],
    seen = new Set(),
    lines = new Set(),
    items = [];
  for (const book of books) {
    const { review = {}, marks = [], done = {} } = load(book),
      cards = review.cards || {};
    function add(group, c, l, n, reason, order = 0, game = null) {
      const line = game == null ? book.chapters[c]?.lines[l] : book.games[game];
      if (!line || !Number.isInteger(n) || n < 0) return;
      if (n % 2 !== Number(book.side === "black")) n++;
      if (n >= line.moves.length && group === 2) {
        n = line.moves.length - 1;
        if (n % 2 !== Number(book.side === "black")) n--;
        if (n < 0) return;
        reason = "Last move before bookmark";
      }
      if (n >= line.moves.length) return;
      const id = book.id + ":" + line.id;
      groups[group].push({
        book: book.id,
        id,
        line: line.id,
        game: game != null,
        n,
        reason,
        order,
      });
    }
    for (const [key, card] of Object.entries(cards)) {
      if (card.due > now) continue;
      const [c, l] = key.split("-").map(Number);
      add(
        0,
        c,
        l,
        card.at ?? book.start,
        card.level
          ? "Scheduled review · Stage " + card.level
          : "Relearn · Previous miss or hint",
        card.due,
      );
    }
    for (const log of review.log || []) {
      if (cards[log.k]?.due > now) continue;
      const [c, l] = log.k.split("-").map(Number);
      add(
        1,
        c,
        l,
        log.at,
        log.m === "Hint" ? "Previous hint" : "Previous mistake",
        -log.time,
      );
    }
    for (const [id, card] of Object.entries(gameCards)) {
      if (!id.startsWith(book.id + ":") || card.due > now) continue;
      const game = book.games.findIndex((g) => book.id + ":" + g.id === id);
      if (game >= 0)
        add(0, 0, 0, card.at, "Saved game · Due now", card.due, game);
    }
    for (const m of marks) {
      const card =
        m.game == null
          ? cards[m.c + "-" + m.l]
          : gameCards[book.id + ":" + book.games[m.game]?.id];
      if (card?.due > now) continue;
      add(
        2,
        m.c,
        m.l,
        m.n,
        m.game == null ? "Saved position" : "Saved game",
        0,
        m.game,
      );
    }
    book.chapters.forEach((ch, c) =>
      ch.lines.forEach((line, l) => {
        const key = c + "-" + l;
        if (cards[key]) return;
        const n =
          book.start + Number(book.start % 2 !== Number(book.side === "black"));
        for (let at = n; at < line.moves.length; at += 2)
          add(
            done[key] ? 4 : 3,
            c,
            l,
            at,
            done[key] ? "Previous practice" : "New position",
            at - n,
          );
      }),
    );
  }
  const available = new Map(books.map((b) => [b.id, b]));
  for (const candidates of groups) {
    candidates.sort((a, b) => a.order - b.order);
    for (const item of candidates) {
      if (lines.has(item.id)) continue;
      const ref = resolveDaily(available.get(item.book), item);
      if (!ref) continue;
      const key = ref.fen.split(" ").slice(0, 4).join(" ");
      if (seen.has(key) || (candidates !== groups[0] && recent.includes(key)))
        continue;
      items.push({ ...item, key });
      seen.add(key);
      lines.add(item.id);
      if (items.length >= limit) return items;
    }
  }
  return items;
}
function resolveDaily(book, item) {
  if (!book) return null;
  let line, title, params, k;
  if (item.game) {
    const game = book.games.findIndex((g) => g.id === item.line);
    if (game < 0) return null;
    line = book.games[game];
    title = line.who;
    params = { game, n: item.n };
  } else {
    const c = book.chapters.findIndex((ch) =>
      ch.lines.some((line) => line.id === item.line),
    );
    if (c < 0) return null;
    const l = book.chapters[c].lines.findIndex((x) => x.id === item.line);
    line = book.chapters[c].lines[l];
    title = book.chapters[c].name + " · Line " + (l + 1);
    params = { c, l, n: item.n };
    k = c + "-" + l;
  }
  const g = new Chess();
  for (const san of line.moves.slice(0, item.n)) g.move(san);
  const fen = g.fen(),
    move = g.move(line.moves[item.n]);
  const note = line.notes?.[item.n + Number(item.game)];
  return { book, title, params, k, fen, move, note };
}
function setupDaily(enter, schedule, current) {
  const root = get("daily"),
    dialog = get("exercise");
  const books = [current, ...catalog.filter((b) => b !== current)];
  const load = (b) => {
    const key = packKey(b.id);
    return {
      review: read(key + ".review", {}),
      marks: read(key + ".marks", []),
      done: read(key + ".done", {}),
    };
  };
  const resolve = (item) =>
    resolveDaily(
      books.find((b) => b.id === item.book),
      item,
    );
  let data = read(dailyKey, { history: {}, games: {}, limit: 5 });
  const persist = () => {
    try {
      localStorage.setItem(dailyKey, JSON.stringify(data));
      return true;
    } catch {
      get("dailyWarning").hidden = false;
      return false;
    }
  };
  const today = () => data.history[dayKey()] || { clean: 0, help: 0, skip: 0 };
  function queue(size) {
    return dailyQueue(
      books,
      load,
      Date.now(),
      size,
      data.games,
      data.recent?.day === dayKey() ? data.recent.keys : [],
    );
  }
  function draw() {
    const session =
        data.session?.items.every((x) => x.result) &&
        data.session.date !== dayKey()
          ? null
          : data.session,
      stats = today(),
      total = stats.clean + stats.help;
    const index = session?.items.findIndex((x) => !x.result);
    const running = session && index >= 0;
    let streak = 0,
      date = new Date();
    if (!total) date.setDate(date.getDate() - 1);
    while (
      data.history[dayKey(date)]?.clean + data.history[dayKey(date)]?.help >
      0
    ) {
      streak++;
      date.setDate(date.getDate() - 1);
    }
    const ready = running ? session.items : queue(data.limit);
    const metric = (value, title) =>
      "<div><b>" + value + "</b><small>" + title + "</small></div>";
    root.innerHTML =
      '<div class="dailyHead"><div><small>DAILY TRAINING</small><h2>' +
      (running
        ? "Continue your session"
        : session
          ? "Session complete"
          : "Today’s session") +
      '</h2></div><div class="dailyMetrics">' +
      metric(total, "Answered today") +
      metric(
        total ? Math.round((stats.clean * 100) / total) + "%" : "—",
        "First try",
      ) +
      metric(streak, "Day streak") +
      '</div></div><div id="dailyPlan"></div><div id="dailyButtons"></div><div id="dailySummary"></div>';
    const plan = get("dailyPlan"),
      controls = get("dailyButtons");
    if (running) {
      plan.textContent =
        index +
        " of " +
        session.items.length +
        " finished · Up next — " +
        ready[index].reason;
    } else {
      const counts = {};
      for (const item of ready) {
        const reason = item.reason.split(" · ")[0];
        counts[reason] = (counts[reason] || 0) + 1;
      }
      plan.textContent = ready.length
        ? Object.entries(counts)
            .map(([r, n]) => r + " × " + n)
            .join(" · ")
        : "All caught up. Come back when a review is due.";
      if (ready.length) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Daily session length");
        for (const size of [3, 5, 10])
          select.add(new Option(size + " positions", size));
        select.value = data.limit;
        select.onchange = () => {
          data.limit = Number(select.value);
          persist();
          draw();
        };
        controls.append(select);
      }
    }
    if (ready.length) {
      const start = document.createElement("button");
      start.id = "startDaily";
      start.textContent = running
        ? "Resume session →"
        : (session ? "Start another" : "Start session") +
          " · " +
          ready.length +
          " →";
      start.onclick = () => {
        if (!running) {
          const items = queue(data.limit);
          if (!items.length) {
            draw();
            return;
          }
          data.session = { id: Date.now(), items };
          persist();
        }
        run();
      };
      controls.append(start);
    }
    if (session && !running) {
      const summary = get("dailySummary");
      summary.innerHTML =
        "<h3>" +
        ["clean", "help", "skip"]
          .map(
            (result, i) =>
              session.items.filter((x) => x.result === result).length +
              " " +
              ["first try", "assisted", "skipped"][i],
          )
          .join(" · ") +
        "</h3>";
      for (const item of session.items) {
        const ref = resolve(item);
        if (!ref) continue;
        const row = document.createElement("button");
        row.innerHTML =
          "<span>" +
          esc(ref.title) +
          "<small>" +
          esc(ref.book.title) +
          " · " +
          esc(item.reason) +
          "</small></span><b>" +
          { clean: "First try", help: "Assisted", skip: "Skipped" }[
            item.result
          ] +
          " ↗</b>";
        row.onclick = () => enter(ref.params, ref.book);
        summary.append(row);
      }
    }
  }
  function run() {
    const session = data.session,
      index = session.items.findIndex((x) => !x.result);
    if (index < 0) {
      dialog.close();
      draw();
      return;
    }
    const item = session.items[index],
      ref = resolve(item);
    if (!ref) {
      item.result = "skip";
      persist();
      run();
      return;
    }
    const { book, title, k, move, fen, note } = ref;
    const lesson = {
      id: "daily",
      type: "daily",
      title,
      fen,
      prompt:
        item.reason +
        ". Play the " +
        (item.game ? "game" : "repertoire") +
        " move for " +
        book.side +
        ".",
      source: book.title,
      moves: [move.san],
      hints: [
        "Move the " +
          names[move.piece] +
          " from " +
          move.from +
          " to " +
          move.to +
          (move.promotion ? " and promote to " + names[move.promotion] : "") +
          ".",
      ],
      explanation:
        move.san + " · " + (note || "This is the move in the selected line."),
    };
    function finish(result) {
      if (item.result) return;
      const now = Date.now(),
        token = session.id + ":" + index;
      if (result !== "skip") {
        const db = load(book).review;
        db.cards ??= {};
        db.log ??= [];
        const cards = item.game ? data.games : db.cards,
          key = item.game ? item.id : k;
        const prev = cards[key];
        if (prev?.dailyToken !== token) {
          const card = nextReview(prev, result === "help", item.n, now);
          cards[key] = { ...card, dailyToken: token };
          if (!item.game) {
            if (item.miss) {
              const old = db.log.find(
                (x) => x.k === k && x.at === item.n && x.m === item.miss,
              );
              db.log = db.log.filter((x) => x !== old);
              db.log.unshift({
                k,
                at: item.n,
                m: item.miss,
                time: now,
                count: (old?.count || 0) + 1,
              });
            }
            try {
              localStorage.setItem(
                packKey(book.id) + ".review",
                JSON.stringify(db),
              );
            } catch {
              get("dailyWarning").hidden = false;
            }
          }
        }
        get("response").textContent +=
          " Next review · " + new Date(cards[key].due).toLocaleString();
      }
      item.result = result;
      const stats = today();
      if (result !== "skip") {
        if (data.recent?.day !== dayKey())
          data.recent = { day: dayKey(), keys: [] };
        data.recent.keys.push(item.key);
      }
      session.date = dayKey();
      stats[result]++;
      data.history[dayKey()] = stats;
      persist();
      schedule();
      draw();
    }
    openExercise(book, lesson, {
      label: "Daily · " + (index + 1) + " / " + session.items.length,
      last: index === session.items.length - 1,
      miss(m) {
        if (!item.miss) {
          item.miss = m;
          persist();
        }
      },
      solve() {
        finish(item.miss ? "help" : "clean");
      },
      skip() {
        finish("skip");
        run();
      },
      next: run,
    });
  }
  draw();
  window.addEventListener("storage", (e) => {
    if (e.key === dailyKey) {
      if (dialog.open && get("exercisePick").hidden) dialog.close();
      data = read(dailyKey, { history: {}, games: {}, limit: 5 });
      draw();
    }
  });
  let date = dayKey();
  setInterval(() => {
    if (!dialog.open) {
      if (date !== dayKey() || !data.session?.items.some((x) => !x.result)) {
        date = dayKey();
        draw();
        schedule();
      }
    }
  }, 60000);
}
