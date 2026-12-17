import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { INeed } from "./INeed";
import { measureStepStance } from "./measureStepStance";

describe("measureStepStance", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const root: IAutoMovieVector3 = { x: 0, y: 1.4, z: 0 };
  function goal(x: number, z: number, reach: number): INeed {
    return { root, target: { ...root, x, z }, reach };
  }
  function solve(needs: INeed[]): IAutoMovieVector3 {
    const stance = requireMotionValue(measureStepStance(context, needs, ["stay", "step"]));
    const step = AutoMovieCoreVector3.subtract(stance.root.position, context.entry.posture.root);
    for (const need of needs) {
      const joint = AutoMovieCoreVector3.add(need.root, step);
      assert.ok(Math.hypot(
        joint.x - need.target.x,
        joint.y - need.target.y,
        joint.z - need.target.z,
      ) <= need.reach);
    }
    return step;
  }
  test("two oblique goals require more than the projected shortfalls", () => {
    const d: number = Math.SQRT1_2;
    const needs: INeed[] = [goal(-d, d, 0.8), goal(d, d, 0.8)];
    for (const need of needs) {
      const miss: number = Math.hypot(need.target.x, need.target.z - 0.2 / d) - need.reach;
      assert.ok(miss > 0.024 && miss < 0.025);
    }
    const step = solve(needs);
    assert.ok(Math.abs(step.x) < 1e-12);
    assert.ok(Math.abs(step.z - (d - Math.sqrt(0.14))) < 1e-12);
    assert.deepEqual(solve([...needs].reverse()), step);
  });
  test("keeps an initially reachable goal, including the single tangent stance", () => {
    const forward = goal(0, 0.75, 0.5);
    const behind = goal(0, -0.25, 0.5);
    assert.deepEqual(solve([forward, behind]), { x: 0, y: 0, z: 0.25 });
    assert.equal(measureStepStance(context, [forward, goal(0, -0.26, 0.5)], ["step"]).success, false);
    assert.equal(measureStepStance(context, [forward, { ...behind, target: { ...root, y: 2 } }], ["step"]).success, false);
  });
});
