import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { sameContent } from "./sameContent";

const { appendFindings, findingLines } = AutoMovieRenderCapture;

const base = { path: "width", reason: "Too small", value: 0, source: { value: 1 } };
const rows = (values: readonly unknown[]) =>
  values.map((value) => ({ label: "draw", finding: { ...base, value } }));

test("keeps two findings apart that share a path and a reason", () => {
  const values = [0, -0, -1, null, NaN, Infinity, -Infinity, [0], [0, 1], { 0: 0 },
    new Map([["width", 0]]), new Map([["width", 1]])];
  const prior = Object.freeze(rows(values));
  const errors = [
    { ...base, source: { value: 2 } }, { ...base, fix: "Widen it" },
    { ...base, expected: "positive" }, { ...base, axis: "height" },
    { ...base, archetype: "lamp" }, { ...base, location: { subject: "lamp" } },
    { ...base, feasible: null }, { ...base, feasible: { maximum: 3 } },
  ];
  const warnings = [{ ...base, severity: "warning" }];
  const kept = appendFindings(prior, "draw", {
    success: false, errors: [...errors, { source: { value: 1 }, value: 0, path: "width", reason: "Too small" }],
    warnings,
  });
  assert.deepEqual(kept, [...prior, ...[...errors, ...warnings].map((finding) => ({ label: "draw", finding }))]);
  const lines = findingLines(kept);
  assert.equal(new Set(lines).size, kept.length);
  assert.deepEqual(findingLines(kept), lines);
  assert.deepEqual(prior, rows(values));
  assert.match(lines[1]!, /value=-0$/u);
  assert.match(lines[values.length]!, /source\.value=2/u);
  assert.deepEqual(findingLines(rows([[0, 1], [0]])), [
    "draw: width: Too small value.1=1", "draw: width: Too small value.1=[missing]",
  ]);
  assert.ok(sameContent({ x: NaN, y: [1] }, { y: [1], x: NaN }));
  assert.ok(!sameContent([0], { 0: 0 }));
});

test("numbers findings whose contents read alike", () => {
  const prefix = "a".repeat(200);
  const lines = findingLines(rows([new Map(), new Map(), prefix + "b", prefix + "c", new Set([2, 1])]));
  assert.deepEqual(lines.map((line) => line.slice(0, 3)), ["1. ", "2. ", "3. ", "4. ", "5. "]);
  assert.ok(lines[2]!.endsWith("…[cut]"));
  assert.ok(lines[4]!.endsWith("Set(2, 1)"));
});

test("writes a content that repeats itself or cannot be read", () => {
  const recursive: unknown[] = [];
  recursive.push(recursive);
  const unreadable = { get field(): never { throw new Error("unavailable"); } };
  const lines = findingLines(rows([recursive, unreadable, undefined]));
  assert.match(lines[0]!, /\[circular\]/u);
  assert.match(lines[1]!, /\[unreadable\]/u);
  assert.deepEqual(findingLines([{ label: "a\nb", finding: { path: "c\rd", reason: "e\nf" } }]),
    ["a\\nb: c\\rd: e\\nf"]);
});
