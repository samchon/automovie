import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { createBareStrikingTool } from "../striking-held/createBareStrikingTool";
import { prepareStrikingHeldGoal } from "../striking-held/prepareStrikingHeldGoal";
import { prepareStrikingHeldHand } from "../striking-held/prepareStrikingHeldHand";
import { courtRacketWrist } from "./courtRacketWrist";

describe("courtRacketWrist", () => {
  test("inverts the impact face offset and interpolates approach and chest-frame recovery", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const tool = createBareStrikingTool(body, "right");
    const axis = { x: 0, y: 1, z: 0 };
    const face = { x: 0, y: 0, z: 1 };
    const bend = { x: 0.4, y: -0.5, z: -0.2 };

    const wrist = courtRacketWrist(context, tool, axis, face, bend);
    const impact = prepareStrikingHeldHand(tool, 0, axis, face)({ x: 0, y: 0, z: 0 });
    const expectedFit = prepareStrikingHeldGoal(context, tool, 0)(impact, bend);
    assert.ok(
      vclose(
        wrist.faceOffset,
        AutoMovieEngineVector3.scale(expectedFit.point, -1),
        1e-12,
      ),
    );

    const targetWrist = { x: 0.32, y: 1.25, z: 0.44 };
    const atImpact = wrist.goal(context.entry.posture, targetWrist, 1, 0);
    const grip = humanHandPrepareOffset(body, "right", "grip")().point;
    const expectedImpactGoal = prepareStrikingHeldGoal(context, tool, 0)(
      {
        point: AutoMovieEngineVector3.add(
          targetWrist,
          AutoMovieEngineQuaternion.rotateVector(impact.rotation, grip),
        ),
        rotation: impact.rotation,
      },
      bend,
    );
    assert.ok(vclose(atImpact.point, expectedImpactGoal.point, 1e-12));
    assert.ok(qclose(atImpact.rotation!, expectedImpactGoal.rotation!, 1e-12));

    const recovered = wrist.goal(context.entry.posture, targetWrist, 0, 1);
    const turnedPosture = { ...context.entry.posture, yaw: 90 };
    const recoveredTurned = wrist.goal(turnedPosture, targetWrist, 0, 1);
    const yawQuarter = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 2);
    assert.ok(
      qclose(
        recoveredTurned.rotation!,
        AutoMovieEngineQuaternion.multiply(yawQuarter, recovered.rotation!),
        1e-6,
      ),
    );
  });
});
