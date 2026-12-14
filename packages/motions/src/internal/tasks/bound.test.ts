import type { IAutoMovieMotionError, IAutoMovieMotionHumanBalance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { bound } from "./bound";

describe("bound", (): void => {
  const events: readonly string[] = ["start", "ready", "strokeStart", "strokeEnd", "relax", "end"];

  test("bounds an unbounded balance by the fallback instant", (): void => {
    assert.equal(requireMotionValue(bound(undefined, "strokeStart", "balance.from")), "strokeStart");
    assert.equal(requireMotionValue(bound(undefined, "strokeEnd", "balance.to")), "strokeEnd");
  });

  test("bounds a balance by one of the wipe's own events", (): void => {
    for (const event of events)
      assert.equal(requireMotionValue(bound({ event }, "strokeStart", "balance.from")), event);
    assert.equal(requireMotionValue(bound({ event: "relax", index: 0 }, "strokeEnd", "balance.to")), "relax");
  });

  test("refuses another action's event, a repeat or an unknown event", (): void => {
    function refuses(value: IAutoMovieMotionHumanBalance.IBound, reason: string): void {
      const result: ReturnType<typeof bound> = bound(value, "strokeEnd", "balance.to");
      assert.ok(!result.success && result.value === null);
      const finding: IAutoMovieMotionError = readMotionFinding(result);
      assert.deepEqual(
        [finding.kind, finding.axis, finding.path, finding.value, finding.reason],
        ["parameter", "balance.to", "balance.to", value.event, reason],
      );
      assert.deepEqual(finding.feasible, { kind: "alternatives", values: events });
    }
    refuses(
      { of: "walk", event: "end" },
      "a wipe's balance is bounded by its own events, and walk's end is not one",
    );
    refuses(
      { event: "end", index: 1 },
      "a wipe's balance is bounded by its own events, and end is not one",
    );
    refuses(
      { event: "contact" },
      "a wipe's balance is bounded by its own events, and contact is not one",
    );
  });
});
