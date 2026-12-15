import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { IProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { readHumanArmRestInside } from "../arm-trajectory/solver/readHumanArmRestInside";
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
    // Abduct the shoulder so flexing the elbow does not fold the forearm into the spine.
    joints: { ...stand.joints, rightUpperArm: [0, 30, 0], rightLowerArm: [65, 0, 0], rightHand: [0, 0, 0] },
  };
  const entry: ReturnType<typeof resolve> = resolve(held);
  const placed: IAutoMovieResolvedBones = bones(entry.pose);
  const goal: Parameters<typeof prepareSteeringArm>[4] = {
    point: placed[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
    rotation: placed[AutoMovieCoreBoneIndex.rightHand]!.worldRotation,
    bend: placed[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition,
    contact: { x: 0, y: 0, z: 0 },
    reach: "exact",
  };
  const context: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(body, ["right"]);
  const rest: IProblem = {
    body,
    times: [0.25],
    bases: [{ pose: entry.pose, others: [] }],
    arms: [{ side: "right", rest: prepareHumanArmAnglesAngles("right")(entry.pose), sites: [undefined] }],
    ratio: () => 0,
  };
  assert.equal(readHumanArmRestInside(context(rest), rest), undefined);
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  // The final hand turn needs correction. The obstacle and the slip are
  // absent at both ends, so the same final fit must pass in all three cases.
  function fit(change: "clear" | "slip" | "blocked" | "entry"): ReturnType<typeof prepareSteeringArm> {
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
      body, "right", plan, 0.25, goal, resolve, bones, 0.25,
      (frame: Parameters<typeof context>[0]): ReturnType<typeof context> => {
        const stop: number | undefined = change === "blocked" ? 0.5 : change === "entry" ? 0.25 : undefined;
        if (stop === undefined || frame.times[0] !== stop) return context(frame);
        return context({
          ...frame,
          bases: [{
            ...frame.bases[0]!,
            externals: [{
              subject: "car",
              part: "door",
              rigid: true,
              pose: { ...identity, position: change === "entry" ? goal.point : goal.bend },
              shapes: [{ kind: "sphere", radius: 0.15, id: "stop", material: "metal", transform: identity }],
            }],
          }],
        });
      },
    );
  }
  const clear: ReturnType<typeof fit> = fit("clear");
  assert.ok(clear.success, clear.success ? undefined : clear.errors[0]!.reason);
  for (const time of [1, 0.25, 0.75, 0.5, 0.25]) {
    const shown = bones(resolve(clear.value.posture(time)).pose)[AutoMovieCoreBoneIndex.rightHand]!;
    assert.ok(AutoMovieCoreVector3.distance(shown.worldPosition, goal.point) <=
      AutoMovieCoreFilmTolerance.SITE);
    assert.ok(AutoMovieCoreQuaternion.angle(shown.worldRotation, goal.rotation) * 180 / Math.PI <=
      AutoMovieCoreFilmTolerance.SITE_ATTITUDE);
  }
  const slip: ReturnType<typeof fit> = fit("slip");
  assert.equal(slip.success, false);
  assert.equal(slip.errors[0]!.axis, "rightArm");
  assert.ok(nclose(slip.errors[0]!.location!.filmTime!, 0.5, 1e-12));
  const blocked: ReturnType<typeof fit> = fit("blocked");
  assert.equal(blocked.success, false);
  assert.equal(blocked.errors[0]!.axis, "region");
  assert.match(blocked.errors[0]!.reason, /car:door/);
  const obstructed: ReturnType<typeof fit> = fit("entry");
  assert.equal(obstructed.success, false);
  assert.match(obstructed.errors[0]!.reason, /car:door/);
  assert.ok(nclose(obstructed.errors[0]!.location!.filmTime!, 0.25, 1e-12));
});
