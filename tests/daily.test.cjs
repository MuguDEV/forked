const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  dailyQueue,
  dayKey,
  nextReview,
  resolveDaily,
  catalog,
} = require("../scripts/check.cjs");
test("Queue prioritizes due, missed, saved and fresh positions and excludes early reviews", () => {
  const load = () => ({
    review: {
      cards: {
        "0-0": { due: 100, level: 1, at: 6 },
        "1-0": { due: 101, level: 2, at: 8 },
      },
      log: [
        { k: "0-0", at: 6, time: 0 },
        { k: "6-0", at: 6, time: 0 },
        { k: "1-0", at: 8, time: 0 },
      ],
    },
    marks: [
      { game: 0, n: 20 },
      { c: 1, l: 0, n: 8 },
    ],
  });
  const items = dailyQueue(catalog, load, 100, 5);
  assert.equal(items.length, 5);
  assert.equal(items[0].line, "line-1-1");
  assert.equal(items[1].reason, "Previous mistake");
  assert.equal(items[2].reason, "Saved game");
  assert.equal(resolveDaily(catalog[0], items[2]).params.game, 0);
  assert.equal(items[3].reason, "New position");
  assert(!items.some((x) => x.line === "line-2-1"));
  assert.equal(new Set(items.map((x) => x.key)).size, 5);
});
test("Daily reviews respect local date changes, stage caps, early repeats and assisted retries", () => {
  assert.equal(dayKey(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  assert.equal(dayKey(new Date(2027, 0, 1, 0, 0)), "2027-01-01");
  const card = nextReview(null, false, 6, 0);
  assert.equal(card.due, 86400000);
  assert.equal(nextReview(card, false, 6, 1), card);
  assert.equal(nextReview(card, true, 6, 2).due, 600002);
  assert.equal(nextReview({ ...card, level: 6 }, false, 6, 86400000).level, 6);
});
test("A second session avoids today's positions until due", () => {
  const first = dailyQueue(catalog, () => ({}), 0, 5);
  const recent = first.map((x) => x.key);
  const more = dailyQueue(catalog, () => ({}), 0, 5, {}, recent);
  assert.equal(more.length, 5);
  assert(more.every((x) => !recent.includes(x.key)));
  const due = dailyQueue(
    catalog,
    () => ({ review: { cards: { "0-0": { due: 10, level: 0, at: 6 } } } }),
    10,
    1,
    {},
    recent,
  );
  assert.equal(due[0].key, first[0].key);
});
