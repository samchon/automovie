import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { measurePhaseLength } from "./measurePhaseLength";

let plain: IAutoMovieMotionHumanActionContext;
let slowed: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  plain = motionActionContext(await humanFixtureBody("m-average"), {});
  slowed = { ...plain, tempo: 1.5 };
});

function refuses(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === axis;
}

test("takes given seconds as they are, reading no variation", () => {
  assert.deepEqual(measurePhaseLength(plain, "a", 0.75), { duration: 0.75, uses: [] });
  assert.deepEqual(measurePhaseLength(plain, "a", 0), { duration: 0, uses: [] });
});

test("scales action-tempo seconds by the action's time scale", () => {
  const length = { type: "action-tempo", seconds: 2 } as const;
  assert.deepEqual(measurePhaseLength(slowed, "a", length), { duration: 3, uses: [] });
  assert.deepEqual(measurePhaseLength({ ...plain, tempo: undefined }, "a", length), { duration: 2, uses: [] });
});

test("refuses negative seconds on the length's axis", () => {
  assert.throws((): unknown => measurePhaseLength(plain, "phases[0].length", -0.1), refuses("phases[0].length"));
  assert.throws(
    (): unknown => measurePhaseLength(slowed, "b", { type: "action-tempo", seconds: -1 }),
    refuses("b"),
  );
});
