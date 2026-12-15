import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareSteeringArm } from "./prepareSteeringArm";

test("a new steering swivel checks intermediate grip and clearance on the unchanged trunk", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(body);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, ["rightHand", "rightLowerArm"]);
  const stand: IAutoMovieMotionHumanPosture = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
  const held: IAutoMovieMotionHumanPosture = {
    ...stand,
    // Translate the fixture without asking the planted feet to stay behind.
    limbs: {},
    joints: { ...stand.joints, rightLowerArm: [65, 0, 0], rightHand: [0, 0, 0] },
  };
  const placed: IAutoMovieResolvedBones = bones(resolve(held).pose);
  const goal: Parameters<typeof prepareSteeringArm>[4] = {
    point: placed[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
    rotation: placed[AutoMovieCoreBoneIndex.rightHand]!.worldRotation,
    bend: placed[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition,
    contact: { x: 0, y: 0, z: 0 },
    reach: "exact",
  };
  const context: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(body, ["right"]);
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  // The final hand turn needs correction. The obstacle and the slip are
  // absent at both ends, so the same final fit must pass in all three cases.
  function fit(change: "clear" | "slip" | "blocked"): ReturnType<typeof prepareSteeringArm> {
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: 1,
      events: [],
      contacts: [],
      posture(t: number): IAutoMovieMotionHumanPosture {
        if (t === 1) return { ...held, joints: { ...held.joints, rightHand: [25, 0, 0] } };
        if (change === "slip" && t === 0.5)
          return { ...held, root: { ...held.root, x: held.root.x + 0.1 } };
        return held;
      },
    };
    return prepareSteeringArm(
      body, "right", plan, 0.25, goal, resolve, bones, false,
      (frame: Parameters<typeof context>[0]): ReturnType<typeof context> => {
        if (change !== "blocked" || frame.times[0] !== 0.5) return context(frame);
        return context({
          ...frame,
          bases: [{
            ...frame.bases[0]!,
            externals: [{
              subject: "car",
              part: "door",
              rigid: true,
              pose: { ...identity, position: goal.bend },
              shapes: [{ kind: "sphere", radius: 0.15, id: "stop", material: "metal", transform: identity }],
            }],
          }],
        });
      },
    );
  }
  const clear: ReturnType<typeof fit> = fit("clear");
  assert.ok(clear.success, clear.success ? undefined : clear.errors[0]!.reason);
  const slip: ReturnType<typeof fit> = fit("slip");
  assert.equal(slip.success, false);
  assert.equal(slip.errors[0]!.axis, "rightArm");
  assert.ok(nclose(slip.errors[0]!.location!.filmTime!, 0.5, 1e-12));
  const blocked: ReturnType<typeof fit> = fit("blocked");
  assert.equal(blocked.success, false);
  assert.equal(blocked.errors[0]!.axis, "region");
  assert.match(blocked.errors[0]!.reason, /car:door/);
});
