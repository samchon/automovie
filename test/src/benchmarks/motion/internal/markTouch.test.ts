import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "vitest";

import { markTouch } from "./markTouch.ts";
import { markWorkload } from "./markWorkload.ts";

const root = "packages/geometry/src/internal/solid-travel/";
const read = (name: string): string =>
  readFileSync(resolve(__dirname, "../../../../..", root + name), "utf8");

test("contact counters mark each owner of the current search once", async () => {
  assert.equal(await markWorkload("first-touch", undefined, false), undefined);
  const marker = await markWorkload("first-touch", [], false);
  assert.ok(marker);
  const marked = ["firstTouch.ts", "surfaceInterval.ts", "clearSurfaceSpan.ts"].map((name) => {
    const text: string = marker.instrument(root + name, read(name));
    assert.throws(() => marker.instrument(root + name, read(name)), /Duplicate/);
    return text;
  }).join("\n");
  for (const key of ["pairs", "spans", "excludedSpans", "closedForms", "walkedSpans", "gaps", "sweptProofs"])
    assert.equal(marked.split('"touch.' + key + '"').length - 1, 1, key);
  assert.deepEqual(marker.finish(), { touch: true });
});

test("contact counters refuse a missing, repeated or absent site", () => {
  const older = "let time: number = mover!.start;\nlet next: number = until;";
  const marks = markTouch();
  assert.equal(marks.instrument("elsewhere.ts", older), older);
  assert.throws(() => marks.finish(), /Missing contact source/);
  assert.match(marks.instrument(root + "firstTouch.ts", older), /touch\.gaps/);
  assert.deepEqual(marks.finish(), { touch: true });
  for (const text of ["", older + older])
    assert.throws(() => markTouch().instrument(root + "firstTouch.ts", text), /Missing or repeated/);
  const split = markTouch();
  split.instrument(root + "firstTouch.ts", read("firstTouch.ts"));
  assert.throws(() => split.finish(), /surfaceInterval/);
});
