import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanTrunkPoseSway } from "./humanTrunkPoseSway";

describe("humanTrunkPoseSway", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones = (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    preparePoseBones(body)(prepareResolveHumanPosture(body)(posture).pose);
  const at = (posture: IAutoMovieMotionHumanPosture, bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
    bones(posture)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  const stand = prepareStandPosture(body);
  const standing: IAutoMovieMotionHumanPosture = stand({ x: 0, y: 0, z: 0 }, 0);
  const sway = (
    angles: IAutoMovieMotionHumanLean.IAngles,
    shift: IAutoMovieVector3,
    asked: number[] = [],
  ) =>
    humanTrunkPoseSway({
      body,
      start: 0.5,
      end: 2,
      angles: (t: number): IAutoMovieMotionHumanLean.IAngles => (asked.push(t), angles),
      shift: (t: number): IAutoMovieVector3 => (asked.push(t), shift),
    });

  test("reads its tilt and its travel once each, at the second it writes", (): void => {
    const asked: number[] = [];
    sway({ pitch: 0, roll: -6 }, { x: 0.15, y: 0, z: 0.02 }, asked).write(standing, 1.25);
    assert.deepEqual(asked, [1.25, 1.25]);
  });

  test("carries the hips by the floor shift, ignores its height, and lowers them until the planted legs reach", (): void => {
    const swayed: IAutoMovieMotionHumanPosture = sway({ pitch: 0, roll: -6 }, { x: 0.15, y: 5, z: 0.02 }).write(standing, 1.25);
    const from: IAutoMovieVector3 = at(standing, "hips");
    const to: IAutoMovieVector3 = at(swayed, "hips");
    assert.equal(swayed.roll, -6);
    assert.ok(Math.abs(to.x - from.x - 0.15) <= 1e-6);
    assert.ok(Math.abs(to.z - from.z - 0.02) <= 1e-6);
    // The planted legs lower the hips by more than a millimetre and less
    // than 20 cm, never toward the 5 m height asked.
    const drop: number = from.y - to.y;
    assert.ok(drop > 0.001 && drop < 0.2, String(drop));
  });

  test("keeps both feet on their plants and the limb goals and joints it was given", (): void => {
    const swayed: IAutoMovieMotionHumanPosture = sway({ pitch: 0, roll: -6 }, { x: 0.15, y: 0, z: 0.02 }).write(standing, 1.25);
    for (const foot of ["leftFoot", "rightFoot"] as const) {
      const a: IAutoMovieVector3 = at(swayed, foot);
      const b: IAutoMovieVector3 = at(standing, foot);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-3, foot);
    }
    assert.equal(swayed.limbs, standing.limbs);
    assert.equal(swayed.joints, standing.joints);
  });

  test("reads the shift in the performer's own frame", (): void => {
    const facing: IAutoMovieMotionHumanPosture = stand({ x: 0, y: 0, z: 0 }, 90);
    const ahead: IAutoMovieMotionHumanPosture = sway({ pitch: 0, roll: 0 }, { x: 0, y: 0, z: 0.05 }).write(facing, 1);
    // Facing 90 degrees, ahead (+Z) is world +X.
    assert.ok(Math.abs(at(ahead, "hips").x - at(facing, "hips").x - 0.05) <= 1e-6);
    assert.ok(Math.abs(at(ahead, "hips").z - at(facing, "hips").z) <= 1e-6);
  });
});
