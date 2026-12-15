import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanScoop } from "./prepareHumanScoop";

test("a held spoon reaches a displaced ready pose before the fixed loading cue", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: { ...rest.joints, rightUpperArm: [35, 22, 0], rightLowerArm: [75, 0, 0] },
  };
  const { entry } = motionActionContext(body, {}, { posture });
  const demand = body.poseResolution.prepareBones(["rightHand"]);
  const wrist: IAutoMovieResolvedBone = demand.map(entry.pose)[AutoMovieCoreBoneIndex.rightHand]!;
  const frame: IAutoMovieRigidTransform = {
    position: wrist.worldPosition,
    rotation: wrist.worldRotation,
  };
  const params: AutoMovieMotionHumanUtensilTasks.IScoop = {
    spoon: "spoon",
    side: "right",
    frame: { type: "world", transform: frame },
    ready: { ...ORIGIN, position: { x: 0, y: 0, z: 0.005 } },
    loaded: ORIGIN,
    lifted: { ...ORIGIN, position: { x: 0, y: 0.005, z: 0 } },
    scoopSeconds: 0.5,
    liftSeconds: 0.5,
  };
  const result: ReturnType<typeof prepareHumanScoop> = prepareHumanScoop(
    motionActionContext(body, params, {
      posture,
      holds: { right: "spoon" },
      props: [{ subject: "spoon", frame, points: {} }],
    }),
  );
  assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
  const plan: IAutoMovieMotionHumanPrepared = result.value;
  assert.ok(nclose(plan.events.find((event) => event.name === "scooped")!.time, 0.5, 1e-12));
  assert.ok(nclose(plan.end, 1, 1e-12));
  assert.ok(!plan.events.some((event) => event.name === "ready"));
  assert.ok(plan.contacts.some(({ part, kind, start, end }) =>
    part === "rightHand" && kind === "grip" && start === 0 && end === 1));
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  // Equal approach and loading distances put the turnaround halfway through.
  for (const time of [0, 0.25, 0.5]) {
    const shown = demand.map(display(read(time, [], undefined, posture)));
    const expected = time === 0.25
      ? AutoMovieCoreVector3.add(frame.position, AutoMovieCoreQuaternion.rotateVector(
          frame.rotation, params.ready.position,
        ))
      : frame.position;
    assert.ok(AutoMovieCoreVector3.distance(
      shown[AutoMovieCoreBoneIndex.rightHand]!.worldPosition, expected,
    ) <= AutoMovieCoreFilmTolerance.REFINEMENT);
  }
});
