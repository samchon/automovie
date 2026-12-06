import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "./prepareAuthoredHumanPhaseSequence";

let context: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

function refuses(axis: string, value: unknown): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis &&
    error.value === value;
}

test("opens each phase where the earlier phases' seconds end, at a neutral manner", () => {
  const phases = prepareAuthoredHumanPhaseSequence(context, {
    phases: [
      { name: "reach", length: 1 },
      { name: "hold", length: 0.5, still: true },
      { name: "quiet", length: 0.25, event: false },
    ],
  });
  assert.equal(phases.time("reach"), 0);
  assert.equal(phases.time("hold"), 1);
  assert.equal(phases.time("quiet"), 1.5);
  assert.equal(phases.end, 1.75);
  // A phase marked `event: false` keeps its instant but emits no event.
  assert.deepEqual(
    phases.events().map(({ name }): string => name),
    ["reach", "hold"],
  );
});

test("refuses a reserved or repeated name at its own phase, before any timing", () => {
  assert.throws(
    (): unknown =>
      prepareAuthoredHumanPhaseSequence(context, {
        phases: [
          { name: "a", length: 1 },
          { name: "end", length: 1 },
        ],
      }),
    refuses("phases[1].name", "end"),
  );
  assert.throws(
    (): unknown =>
      prepareAuthoredHumanPhaseSequence(context, {
        phases: [
          { name: "a", length: 1 },
          { name: "b", length: 1 },
          { name: "a", length: -1 },
        ],
      }),
    refuses("phases[2].name", "a"),
  );
});

test("refuses phases with no length at all", () => {
  assert.throws(
    (): unknown =>
      prepareAuthoredHumanPhaseSequence(context, {
        phases: [
          { name: "a", length: 0 },
          { name: "b", length: 0 },
        ],
      }),
    refuses("phases", 2),
  );
});
