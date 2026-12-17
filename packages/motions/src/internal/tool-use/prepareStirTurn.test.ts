import { AutoMovieCoreQuaternion } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareGraspDemandKey } from "../grasp/prepareGraspDemandKey";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareStirTurn } from "./prepareStirTurn";

test("a freely turning shaft favours the neutral wrist even after an invalid first fit", async () => {
  const body = await humanFixtureBody("m-average");
  const { entry } = motionActionContext(body, {});
  const forward = { x: 0, y: 0, z: 1 };
  const left = { x: 1, y: 0, z: 0 };
  const choose = prepareStirTurn(body, "right");
  const neutral = AutoMovieCoreQuaternion.identity();
  for (const invalid of ["none", "first", "all", "tied"] as const) {
    let first = true;
    const result = choose({
      posture: entry.posture,
      tool: {
        side: "right", length: 0.2, tip: { x: 0, y: -0.2, z: 0 },
        axis: { x: 0, y: -1, z: 0 }, edge: forward, rolls: true, span: null,
      },
      work: { on: { x: -0.2, y: 0.9, z: 0.3 }, radius: 0.04 },
      forward, left, inward: left,
      trial: ({ wrist }) => {
        // Every roll places the same vertical shaft. Only the neutral
        // orientation lets this wrist keep zero deviation at all four sites.
        const flexion = invalid === "all" || (first && invalid === "first")
          ? NaN
          : invalid === "tied"
            ? 0
            : AutoMovieCoreQuaternion.angle(wrist.rotation, neutral);
        first = false;
        return {
          pose: {
            ...entry.pose,
            joints: [{ bone: "rightHand", flexion, abduction: null, twist: null }],
          },
          shown: wrist, judged: 0, departure: 0, miss: 0,
        };
      },
    });
    assert.equal(result.demands.length, 4);
    if (invalid === "all") {
      assert.equal(result.error, Infinity);
      const key = prepareGraspDemandKey(body, "right")(result.demands[0]!);
      assert.equal(key.judge!(body.poseResolution.resolveMap(entry.pose)), Infinity);
      continue;
    }
    assert.equal(result.error, 0);
    if (invalid === "tied") {
      assert.equal(result.roll, 0);
      continue;
    }
    for (const demand of result.demands)
      assert.ok(AutoMovieCoreQuaternion.angle(demand.frame.rotation, neutral) < 1e-12);
  }
});
