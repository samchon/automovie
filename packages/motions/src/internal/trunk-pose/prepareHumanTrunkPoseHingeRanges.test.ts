import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareStandStance } from "../foot-support/prepareStandStance";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseHingeRanges } from "./prepareHumanTrunkPoseHingeRanges";
import { prepareHumanTrunkPoseHingeRoom } from "./prepareHumanTrunkPoseHingeRoom";

describe("prepareHumanTrunkPoseHingeRanges", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const hip = prepareHumanTrunkPoseAxis(body)(posture);
  const room: number = prepareHumanTrunkPoseHingeRoom(body)(posture);
  const ranges = prepareHumanTrunkPoseHingeRanges(
    body,
    [null],
    "actor",
    (i: number): string => `leans[${i}].goal.target`,
  )(posture);
  const carried = AutoMovieEngineVector3.add(hip.point, { x: 0, y: 0.75, z: 0.12 });
  const degrees: number = Math.min(25, room / 2);
  const swung = AutoMovieEngineVector3.add(
    hip.point,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(hip.axis)(degrees),
      AutoMovieEngineVector3.subtract(carried, hip.point),
    ),
  );
  const radial = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      swung,
      AutoMovieEngineVector3.add(
        hip.point,
        AutoMovieEngineVector3.scale(
          hip.axis,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(swung, hip.point),
            hip.axis,
          ),
        ),
      ),
    ),
  );

  test("admits a 1 mm surface goal at the exact and 1-ULP tangent boundary without cancellation refusal", () => {
    const reach: number = 0.001;
    for (const overshoot of [0, 1e-16, 1e-14, 5e-13]) {
      const point = AutoMovieEngineVector3.addScaled(swung, radial, reach + overshoot);
      const result = ranges([{ side: "right", from: carried, point, rotation: { x: 0, y: 0, z: 0, w: 1 }, reach }]);
      assert.equal(result.success, true, `expected tangent goal at overshoot ${overshoot} to succeed`);
      if (result.success) {
        assert.equal(result.value.length, 1);
        assert.ok(nclose(result.value[0]![0], degrees, 1e-6));
        assert.ok(nclose(result.value[0]![1], degrees, 1e-6));
      }
    }
  });

  test("still refuses a goal measurably past the surface reach", () => {
    const reach: number = 0.001;
    const point = AutoMovieEngineVector3.addScaled(swung, radial, reach + 1e-4);
    const result = ranges([{ side: "right", from: carried, point, rotation: { x: 0, y: 0, z: 0, w: 1 }, reach }]);
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.errors[0]?.kind, "reach");
      assert.equal(result.errors[0]?.axis, "leans[0].goal.target");
    }
  });
});
