function tree() {
  let root = { kids: {}, count: 0 };
  for (let a of all) {
    let t = root;
    a.moves.forEach((m, i) => {
      t = t.kids[m] ??= { kids: {}, count: 0, a, i, m };
      t.count++;
      if (i === a.moves.length - 1) t.a = a;
    });
  }
  panel(
    "Opening tree",
    "<p>Expand a branch to see its replies. Select a move to study that position. Counts show how many lines pass through each move.</p><div id=tree></div>",
  );
  function grow(t, el, active) {
    for (let x of Object.values(t.kids)) {
      let onPath = active;
      let div = document.createElement("div"),
        path = [x];
      while (Object.keys(x.kids).length === 1) {
        x = Object.values(x.kids)[0];
        path.push(x);
      }
      let r = document.createElement("div");
      r.className = "path";
      let sub = document.createElement("div");
      sub.className = "sub";
      let exp = document.createElement("button"),
        kids = Object.keys(x.kids).length;
      exp.onclick = () => {
        sub.hidden = !sub.hidden;
        exp.textContent = sub.hidden ? "＋" : "−";
      };
      exp.title = "Toggle replies";
      r.append(exp);
      path.forEach((z) => {
        let b = document.createElement("button");
        onPath = onPath && moves[z.i] === z.m;
        if (onPath && n === z.i + 1) b.className = "chosen";
        b.textContent =
          (z.i % 2
            ? z === path[0]
              ? (z.i + 1) / 2 + "…"
              : ""
            : z.i / 2 + 1 + ".") + z.m;
        b.onclick = () => {
          popup().close();
          master = null;
          practice = false;
          switchTo(z.a, z.i + 1);
          window.scrollTo(0, 0);
        };
        r.append(b);
      });
      let s = document.createElement("small");
      s.textContent = kids ? x.count + " lines" : data[x.a.i].name;
      r.append(s);
      sub.hidden = !onPath;
      exp.textContent = kids ? (sub.hidden ? "＋" : "−") : "·";
      exp.disabled = !kids;
      div.append(r, sub);
      el.append(div);
      grow(x, sub, onPath);
    }
  }
  grow(root, $("tree"), true);
}
