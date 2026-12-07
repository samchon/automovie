import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareLiveHumanLegGoal } from "./prepareLiveHumanLegGoal";

describe("prepareLiveHumanLegGoal", () => {
  test("places the ankle at the placement frame, includes the MTP bearing contact iff planted, and preserves lateral-axis knee heading past a 90 deg foot pitch", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const legGoal = prepareLiveHumanLegGoal(body, "right");
    const posture = { root: { x: 0.2, y: 0.9, z: -0.3 }, yaw: 30 };

    const yawQuat: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45);
    const steepPitch: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(110);
    const pitchedRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(yawQuat, steepPitch);

    const flatPlacement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0.32, y: 0.08, z: -0.25 },
      rotation: yawQuat,
    };
    const pitchedPlacement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0.32, y: 0.08, z: -0.25 },
      rotation: pitchedRotation,
    };

    const plantedGoal: IAutoMovieHumanLimbGoal = legGoal(
      posture,
      flatPlacement,
      true,
    );
    const airborneGoal: IAutoMovieHumanLimbGoal = legGoal(
      posture,
      pitchedPlacement,
      false,
    );

    assert.ok(vclose(plantedGoal.point, flatPlacement.ankle, 1e-12));
    assert.ok(plantedGoal.rotation !== undefined);
    assert.ok(qclose(plantedGoal.rotation, yawQuat, 1e-12));
    assert.equal(plantedGoal.planted, true);
    assert.ok(plantedGoal.contact !== undefined);

    assert.equal(airborneGoal.planted, undefined);
    assert.equal(airborneGoal.contact, undefined);
    assert.ok(airborneGoal.rotation !== undefined);
    assert.ok(qclose(airborneGoal.rotation, pitchedRotation, 1e-12));
    assert.ok(vclose(airborneGoal.bend, plantedGoal.bend, 1e-9));
  });
});
