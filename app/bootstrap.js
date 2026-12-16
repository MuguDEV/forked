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
libraryReady
  .then(() => {
    if (active && !isLayoutBook(active)) return boot();
  })
  .catch(() => alert("Could not start the Forked reader."));
