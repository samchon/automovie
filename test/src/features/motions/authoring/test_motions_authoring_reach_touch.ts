import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { preparedCurve } from "../../internal/prepared/preparedCurve";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { prepareFrameRead } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareFrameRead";

/**
 * A goal stage marked `touch` is met exactly at its instant: two hands that
 * meet at one shared contact meet each other, not each its own region of it.
 *
 * On a trained m-average performer standing facing +Z, the right palm is laid
 * flat on a world point 0.3 m below and 0.45 m ahead of the right shoulder, at
 * `contact`, held to `release`, with a 1 cm positional tolerance ball:
 *
 * 1. Without `touch` the goal draws the performer's endpoint scatter inside the
 *    ball (`reach.hand.scatter`); with it the stage draws none and reports the
 *    touch's precision default (`contact.touch`).
 * 2. Composed into an act, the touching palm lies on the point at the contact
 *    within 1 mm, far inside the 1 cm ball the plain goal may use.
 * 3. A fixed touch at the very last key reaches from the outgoing translated
 *    trunk, using the palm's world frame at the authored end.
 * 4. A fixed touch cannot replace the continuous entry pose at its own start.
 */
export async function test_motions_authoring_reach_touch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.6 },
  );
  const shoulder = body.poseResolution.prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.45,
  };
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: point,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right" },
    target,
    align: "contact",
    tolerance: { position: { type: "ball", radius: 0.01 } },
  };
  function arm(touch: boolean): IAutoMovieMotionHumanPreparedPart {
    const stage: IAutoMovieMotionHumanReachGoalStage = {
      type: "goal",
      goal,
      start: "contact",
      end: "release",
      ...(touch ? { touch: true as const } : {}),
    };
    return AutoMovieMotionHumanReach.arm(context, {
      phases,
      side: "right",
      stages: [stage],
      start: "start",
      back: "end",
    });
  }
  const plain: IAutoMovieMotionHumanPreparedPart = arm(false);
  const touching: IAutoMovieMotionHumanPreparedPart = arm(true);
  TestValidator.predicate(
    "the plain goal draws its scatter, the touch draws none and reports its precision",
    (plain.variations ?? []).some((use) =>
      use.key.startsWith("reach.hand.scatter"),
    ) &&
      !(touching.variations ?? []).some((use) =>
        use.key.startsWith("reach.hand.scatter"),
      ) &&
      touching.defaults.some((use) => use.key === "contact.touch"),
  );
  const plan =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [touching],
    });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const posture = read(
    phases.time("contact"),
    [],
    undefined,
    context.entry.posture,
  );
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body)(posture);
  const surface = prepareFrameRead(body, "right", "palm", "relaxed");
  const bones = body.poseResolution.prepareBones(surface.requiredBones()).map(
    pose,
  );
  const contact = surface.read(bones);
  const palm = contact.point;
  const miss: number = AutoMovieEngineVector3.distance(palm, point);
  TestValidator.predicate(
    `the touching palm lies on the point at the contact, ${(miss * 1000).toFixed(3)} mm off`,
    miss < 0.001,
  );

  const displacement = { x: 1, y: 0, z: 0 };
  const outbound = preparedMotion.part({
    tracks: [
      {
        type: "root",
        blend: "add",
        start: 0,
        end: phases.end,
        position: preparedCurve.line(phases.end, [0, 0, 0], [1, 0, 0]),
        rotation: preparedCurve.yaw(phases.end, 0),
      },
    ],
  });
  const terminal = AutoMovieEngineVector3.add(contact.point, displacement);
  const rotation = AutoMovieEngineMath.quaternionFromBasis(
    AutoMovieEngineVector3.cross(contact.normal, contact.forward),
    contact.normal,
    contact.forward,
  );
  const terminalStage: IAutoMovieMotionHumanReachGoalStage = {
    type: "goal",
    start: "end",
    touch: true,
    fixedWrist: true,
    goal: {
      effector: { type: "hand", side: "right", surface: "palm" },
      target: { type: "world", transform: { position: terminal, rotation } },
      freedom: { type: "fixed" },
      margin: { type: "share", share: 1 },
    },
  };
  const coincident = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.arm(context, {
      phases,
      side: "right",
      start: "start",
      recourse: [],
      stages: [{ ...terminalStage, start: "start" }],
    }),
  );
  TestValidator.predicate(
    "fixed contact cannot overwrite the wrist at the trajectory's start",
    coincident?.kind === "parameter" && coincident.axis === "stages",
  );
  const fixed = AutoMovieMotionHumanReach.arm(
    AutoMovieMotionHumanAuthoring.over(context, [outbound]),
    {
      phases,
      side: "right",
      start: "start",
      recourse: [],
      stages: [terminalStage],
    },
  );
  const terminalPlan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: outbound,
    parts: [fixed],
  });
  const readTerminal = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    terminalPlan,
  );
  const terminalPosture = readTerminal(
    AutoMovieEngineMath.adjacentFloat64(phases.end, false),
    [],
    undefined,
    context.entry.posture,
  );
  const lastPalm = surface.read(
    body.poseResolution.prepareBones(surface.requiredBones()).map(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(terminalPosture),
    ),
  );
  TestValidator.predicate(
    "the outgoing translated base meets the final fixed palm contact",
    AutoMovieEngineVector3.distance(lastPalm.point, terminal) <=
      AutoMovieEngineFilmTolerance.REFINEMENT &&
      AutoMovieEngineVector3.distance(lastPalm.normal, contact.normal) <=
        AutoMovieEngineFilmTolerance.REFINEMENT &&
      AutoMovieEngineVector3.distance(lastPalm.forward, contact.forward) <=
        AutoMovieEngineFilmTolerance.REFINEMENT,
  );
}
