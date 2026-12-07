import assert from "node:assert/strict";
import { test } from "vitest";
import type { IScenarioExecutionAssessment } from "./IScenarioExecutionAssessment";
import { assessScenarioExecution } from "./assessScenarioExecution";

type Execution = IScenarioExecutionAssessment["execution"];

const instant = "2026-09-07T00:00:00.000Z";
const failure = new Error("the assertion failed");

void test("reports any valid duration without a cap and keeps the assertion outcome", () => {
  for (const elapsedMs of [0, 499, 500, 501, 60_000, 86_400_000])
    for (const error of [null, failure]) {
      const execution: Execution = {
        name: `test_budget_${elapsedMs}`,
        error,
        started_at: instant,
        completed_at: new Date(Date.UTC(2026, 8, 7) + elapsedMs).toISOString(),
      };
      const snapshot = { ...execution };
      const result = assessScenarioExecution(execution);
      assert.deepEqual(
        [result.elapsedMs, result.timingLabel, result.timingFailure, result.passed],
        [elapsedMs, `${elapsedMs} ms`, null, error === null],
      );
      assert.equal(result.execution, execution);
      assert.equal(result.execution.error, error);
      assert.deepEqual(execution, snapshot);
    }
  // The whole valid Date range, 8.64e15 ms on each side of the epoch.
  for (const error of [null, failure]) {
    const execution: Execution = {
      name: "test_full_timestamp_range",
      error,
      started_at: "-271821-04-20T00:00:00.000Z",
      completed_at: "+275760-09-13T00:00:00.000Z",
    };
    const result = assessScenarioExecution(execution);
    assert.deepEqual(
      [result.elapsedMs, result.timingLabel, result.timingFailure, result.passed],
      [17_280_000_000_000_000, "17280000000000000 ms", null, error === null],
    );
    assert.equal(result.execution.error, error);
  }
});

void test("reads offsets naming the same instant as zero elapsed time", () => {
  const result = assessScenarioExecution({
    name: "test_equal_instants",
    error: null,
    started_at: instant,
    completed_at: "2026-09-07T09:00:00.000+09:00",
  });
  assert.deepEqual(
    [result.elapsedMs, result.timingLabel, result.timingFailure, result.passed],
    [0, "0 ms", null, true],
  );
});

void test("refuses malformed, empty, out-of-range and reversed timing and keeps the assertion error", () => {
  for (const [started_at, completed_at] of [
    ["not-an-instant", instant],
    [instant, "not-an-instant"],
    ["not-an-instant", "also-not-an-instant"],
    ["", instant],
    [instant, ""],
    ["+999999-01-01T00:00:00.000Z", instant],
    [instant, "+999999-01-01T00:00:00.000Z"],
    [instant, "2026-09-06T23:59:59.999Z"],
  ] as const)
    for (const error of [null, failure]) {
      const execution: Execution = { name: "test_invalid_timing", error, started_at, completed_at };
      const result = assessScenarioExecution(execution);
      assert.deepEqual(
        [result.elapsedMs, result.timingLabel, result.timingFailure, result.passed],
        [
          null,
          "invalid timing",
          `Invalid scenario timing: ${JSON.stringify(started_at)} -> ${JSON.stringify(completed_at)}.`,
          false,
        ],
      );
      assert.equal(result.execution, execution);
      assert.equal(result.execution.error, error);
    }
});
