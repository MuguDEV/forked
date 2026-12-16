function loadPart(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.onload = resolve;
    el.onerror = reject;
    document.body.append(el);
  });
}
async function boot() {
  for (const name of [
    "audio",
    "reader",
    "board",
    "variations",
    "motion",
    "review",
    "tree",
    "games",
    "lesson",
    "analysis",
    "start",
  ])
    await loadPart("app/" + name + ".js");
}
if (active && !isLayoutBook(active))
  boot().catch(() =>
    alert("Extract all files from the ZIP before opening Forked."),
  );
