// Run from a machine with GitHub CLI access to Pages settings.
// The website itself never receives your GitHub credentials.
const { spawnSync } = require("node:child_process");
const endpoint = "repos/MuguDEV/forked/pages";
function api(...args) {
  const run = spawnSync("gh", ["api", endpoint, ...args], { encoding: "utf8" });
  if (run.error)
    throw new Error("Install GitHub CLI and run gh auth login first.");
  if (run.status) {
    if (!args.length && run.stderr.includes("404")) return null;
    throw new Error(run.stderr.trim());
  }
  return run.stdout ? JSON.parse(run.stdout) : {};
}
try {
  const current = api();
  if (current) {
    console.log(
      "Existing Pages configuration left unchanged.",
      current.html_url,
      current.source,
      current.status,
    );
  } else if (process.argv[2] === "--enable") {
    const site = api(
      "-X",
      "POST",
      "-f",
      "source[branch]=Main",
      "-f",
      "source[path]=/",
    );
    console.log("Pages requested.", site.html_url);
  } else
    console.log(
      "No visible Pages site. Run node scripts/pages.cjs --enable to publish Main from the repository root.",
    );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
