import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseHingeNearest } from "./prepareHumanTrunkPoseHingeNearest";
import { prepareHumanTrunkPoseHingeRoom } from "./prepareHumanTrunkPoseHingeRoom";

describe("prepareHumanTrunkPoseHingeNearest", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const hip = prepareHumanTrunkPoseAxis(body)(posture);
  const room: number = prepareHumanTrunkPoseHingeRoom(body)(posture);
  const nearest = prepareHumanTrunkPoseHingeNearest(body);
  const carried = AutoMovieEngineVector3.add(hip.point, { x: 0, y: 0.5, z: 0.2 });
  const swung = (degrees: number) =>
    AutoMovieEngineVector3.add(
      hip.point,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(hip.axis)(degrees),
        AutoMovieEngineVector3.subtract(carried, hip.point),
      ),
    );

  test("hinges by the angle about the hip axis that carries the point toward the goal", () => {
    const degrees: number = Math.min(20, room / 2);
    assert.ok(nclose(nearest(posture, carried, swung(degrees)), degrees, 1e-9));
    assert.ok(nclose(nearest(posture, carried, carried), 0, 1e-9));
  });

  test("clamps to no extension and to the hinge's room", () => {
    assert.equal(nearest(posture, carried, swung(-15)), 0);
    assert.ok(nclose(nearest(posture, carried, swung(Math.min(179, room + 10))), Math.min(room, 179), 1e-9));
  });
});
