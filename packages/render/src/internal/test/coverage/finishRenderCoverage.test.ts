import assert from "node:assert/strict";
import { test } from "vitest";

import { finishRenderCoverage } from "./finishRenderCoverage";

test("reports nested WebGL failures before the host strips aggregate members", (): void => {
  const draw: TypeError = new TypeError("interrupted prepass");
  const restore: Error = new Error("destination unavailable");
  const primary: AggregateError = new AggregateError([draw, restore], "draw failed");
  const lines: string[] = [];
  assert.throws((): void => finishRenderCoverage([
    (): never => { throw new AggregateError([restore, "late disposal"], "cleanup failed"); },
  ], { error: primary }, (line: string): void => { lines.push(line); }, []), (error: unknown): boolean => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors[0], primary);
    assert.equal(error.errors[1], restore);
    return true;
  });
  assert.equal(lines.length, 4);
  assert.ok(lines[0]!.includes(draw.name));
  assert.ok(lines[0]!.includes(draw.message));
  assert.ok(lines[0]!.includes(JSON.stringify(draw.stack)));
  assert.ok(lines[1]!.includes(restore.message));
  assert.ok(lines[2]!.includes(restore.message));
  assert.ok(lines[3]!.endsWith("late disposal"));
});

test("keeps cyclic causes bounded and preserves the original exception if reporting fails", (): void => {
  const cycle: AggregateError = new AggregateError([], "cycle");
  cycle.errors.push(cycle, Object.create(null), "tail");
  const lines: string[] = [];
  assert.throws((): void => finishRenderCoverage([], { error: cycle }, (line: string): void => {
    lines.push(line);
    if (lines.length === 3) throw new Error("relay failed");
  }, []), (error: unknown): boolean => error === cycle);
  assert.equal(lines.length, 3);
  assert.ok(lines[0]!.includes(cycle.message));
  assert.ok(lines[1]!.includes("Unprintable failure"));
  assert.ok(lines[2]!.endsWith("tail"));
});

test("relays pixel and cleanup differences while leaving a plain exception to the host", (): void => {
  const primary: Error = new Error("readback failed");
  const differences: string[] = ["unexpected receiver pixel"];
  const lines: string[] = [];
  assert.throws((): void => finishRenderCoverage([
    (): void => { differences.push("unreleased film variants"); },
  ], { error: primary }, (line: string): void => { lines.push(line); }, differences),
  (error: unknown): boolean => error === primary);
  assert.deepEqual(lines, [
    "difference unexpected receiver pixel",
    "difference unreleased film variants",
  ]);
});
