import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import { preparePhaseOpenings } from "./preparePhaseOpenings";

function layout(
  spans: IPhaseTimingLayout["spans"],
  tempo: number = 1,
  hold: number = 1,
): IPhaseTimingLayout {
  return { spans, modifiers: { tempo, hold }, manner: {} };
}

test("opens each phase at the sum of the spans before it, fixed spans included", () => {
  const open = preparePhaseOpenings(
    layout([
      { opening: "start", index: 0 },
      { opening: "gap", duration: 0.5 },
      { opening: "b", index: 1 },
    ]),
    2,
  );
  // Phase 0 opens at 0; 1 s of it and the 0.5 s gap open phase 1 at 1.5 s.
  assert.deepEqual(open([1, 2]), [0, 1.5]);
  // The same reader lays fresh durations out again.
  assert.deepEqual(open([0.25, 2]), [0, 0.75]);
});

test("stretches each span by its manner factor, holds by the hold and the rest by the tempo", () => {
  const open = preparePhaseOpenings(
    layout(
      [
        { opening: "start", index: 0 },
        { opening: "ready", index: 1 },
        { opening: "go", index: 2 },
      ],
      0.5,
      2,
    ),
    3,
  );
  // 1 s at tempo 0.5 shows 0.5 s; the default hold `ready` shows its 1 s twice.
  assert.deepEqual(open([1, 1, 1]), [0, 0.5, 2.5]);
});

test("leaves the clock to decide where it would refuse or overflow", () => {
  const spans: IPhaseTimingLayout["spans"] = [
    { opening: "start", index: 0 },
    { opening: "b", index: 1 },
  ];
  // A factor that is not positive.
  assert.equal(preparePhaseOpenings(layout(spans, 0), 2)([1, 1]), undefined);
  // No length at all.
  assert.equal(preparePhaseOpenings(layout(spans), 2)([0, 0]), undefined);
  // A sum that overflows.
  assert.equal(
    preparePhaseOpenings(layout(spans), 2)([Number.MAX_VALUE, Number.MAX_VALUE]),
    undefined,
  );
  // The smallest positive length still opens its phases.
  assert.deepEqual(preparePhaseOpenings(layout(spans), 2)([0, Number.MIN_VALUE]), [0, 0]);
});
