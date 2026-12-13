import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const bundle = await build({ entryPoints: ["shared/weeklyBlocks.ts"], bundle: true, format: "esm", write: false });
const { weeklyBlocks, overlapsWeeklyBlock } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
test("Sunday Learning holds occupy three distinct hours from December 13, JST", () => {
  const sunday = weeklyBlocks("2026-12-13").filter(b => b.learning);
  assert.deepEqual(sunday.map(b => [b.start, b.end]), [10, 11, 12].map(h => {
    const start = Date.parse(`2026-12-13T${h}:00:00+09:00`);
    return [start, start + 3600000];
  }));
  for (const [i, count] of [4, 0, 1, 1, 1, 1, 0].entries()) {
    assert.equal(weeklyBlocks("2026-12-" + (13+i)).length, count);
    assert.equal(weeklyBlocks("2026-12-" + (20+i)).length, count);
  }
  assert.equal(weeklyBlocks("2026-12-11").length, 0);
  assert.ok(weeklyBlocks("2026-12-18")[0].allDay);
  assert.ok(weeklyBlocks("2026-12-13")[0].learning);
});
test("half-open boundaries and overnight holds", () => {
  const blocked = (a,b) => overlapsWeeklyBlock(Date.parse(a+"+09:00"),Date.parse(b+"+09:00"));
  assert.equal(blocked("2026-12-15T12:10","2026-12-15T13:00"),false);
  assert.equal(blocked("2026-12-15T12:11","2026-12-15T13:01"),true);
  assert.equal(blocked("2026-12-15T19:00","2026-12-15T19:50"),false);
  assert.equal(blocked("2026-12-17T23:50","2026-12-18T00:10"),true);
  assert.equal(blocked("2026-12-19T00:00","2026-12-19T00:50"),false);
});
