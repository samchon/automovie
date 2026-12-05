import {
  AutoMovieEngineBoneIndex,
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
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { prepareFrame as humanHandPrepareFrame } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareFrame";

/**
 * An arm's stages are planned as one trajectory from its entry angles, with
 * the recourse listed for goals beyond reach.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * (0.6 s approach, 0.5 s hold, 0.6 s release), the right palm sent to a world
 * point 0.3 m below and 0.45 m ahead of the right shoulder, laid flat on it
 * (the target's +Y up, a contact), held from `contact` to `release` and back by
 * `end`:
 *
 * 1. The composed act holds the palm on the point at the contact, within 1 cm,
 *    and the arm is back where it hung by the end, within 1 cm at the wrist.
 * 2. The part writes the right arm alone, lists no lean and reports the reach
 *    margin it judged by; naming a `shape` adds the right hand's primitive.
 *    A goal with no positional tolerance draws no endpoint scatter; one with
 *    a 1 cm ball reports its offset draw (`reach.hand.scatter`).
 * 3. A goal 1.3 reaches ahead with the ladder `["lean"]` lists one lean over
 *    the stage, from the reach's start to the return; with an empty ladder it
 *    is refused with `reach` on `stages[0].goal.target`.
 * 4. No stages, and stages out of clock order, are refused with `parameter`
 *    on `stages`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the contact, the return, the part's shape, the recourse and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the owner's part into an act and reads the palm off the plan's posture by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The palm's place is read from the resolved pose's hand frame, never from the owner's own goal.
 */
export async function test_motions_authoring_reach_arm(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.6 },
  );
  const demand = body.poseResolution.prepareBones([
    "rightUpperArm",
    "rightHand",
  ]);
  const bones = demand.map(context.entry.pose);
  const shoulder: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: {
        position: point,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    };
  }
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.45,
  };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right" },
    target: world(point),
    align: "contact",
  };
  const props: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [{ type: "goal", goal, start: "contact", end: "release" }],
    start: "start",
    back: "end",
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, props);
  TestValidator.predicate(
    "the part writes the right arm, lists no lean and reports its margin",
    part.tracks.length === 1 &&
      part.tracks[0]!.type === "limb" && part.tracks[0]!.limb === "rightArm" &&
      part.defaults.some((use) => use.key === "reach.margin"),
  );
  const toleranced: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, {
      ...props,
      stages: [
        {
          type: "goal",
          goal: {
            ...goal,
            tolerance: { position: { type: "ball", radius: 0.01 } },
          },
          start: "contact",
          end: "release",
        },
      ],
    });
  TestValidator.predicate(
    "a goal with no tolerance draws no scatter, and one with a tolerance reports its offset draw",
    !(part.variations ?? []).some((use) => use.key.includes("scatter")) &&
      (toleranced.variations ?? []).some((use) =>
        use.key.startsWith("reach.hand.scatter"),
      ),
  );
  const shaped: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, { ...props, shape: "flat" });
  TestValidator.predicate(
    "a named shape drives the right fingers",
    shaped.tracks.some((track) => track.type === "joint" && track.bone.startsWith("rightIndex")) &&
      shaped.tracks.every((track) => track.type !== "joint" || track.bone.startsWith("right")),
  );

  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function sampled(command: IAutoMovieMotionHumanPreparedPart) {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [command],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number) => read(time, [], undefined, context.entry.posture);
  }
  const read = sampled(part);
  const surface = humanHandPrepareFrame(body, "right", "palm", "relaxed");
  function palm(time: number): IAutoMovieVector3 {
    return surface(demand.map(display(read(time)))).point;
  }
  function wrist(time: number): IAutoMovieVector3 {
    return demand.map(
      display(read(time)),
    )[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  }
  const hung: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  TestValidator.predicate(
    "the palm is on the point at the contact, and the arm hangs again at the end",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(palm(phases.time("contact")), point),
    ) < 0.01 &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(wrist(phases.end * (1 - Number.EPSILON)), hung),
      ) < 0.01,
  );

  const reach: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: "rightArm",
    side: "right",
    target: world(point),
  })(0).reach;
  const far: IAutoMovieMotionHumanEffectorGoal = {
    ...goal,
    target: world({ x: shoulder.x, y: shoulder.y, z: shoulder.z + 1.3 * reach }),
  };
  const leaning: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, {
      ...props,
      stages: [{ type: "goal", goal: far, start: "contact", end: "release" }],
      recourse: ["lean"],
    });
  const leaned = sampled(leaning);
  const advanced = (time: number) =>
    demand.map(
      display(
        leaned(time),
      ),
    )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition.z;
  TestValidator.predicate(
    "the recruited lean brings the shoulder toward the distant goal during the hold",
    advanced(phases.time("contact")) > shoulder.z &&
      advanced(phases.time("release")) > shoulder.z &&
      Math.abs(advanced(phases.end * (1 - Number.EPSILON)) - shoulder.z) < 0.01,
  );
  TestValidator.predicate(
    "an empty ladder refuses a goal beyond reach on the posture beneath it",
    refused(
      () =>
        AutoMovieMotionHumanReach.arm(context, {
          ...props,
          stages: [
            { type: "goal", goal: far, start: "contact", end: "release" },
          ],
          recourse: [],
        }),
      "reach",
      "stages[0].goal.target",
    ),
  );
  TestValidator.predicate(
    "no stages are refused",
    refused(
      () => AutoMovieMotionHumanReach.arm(context, { ...props, stages: [] }),
      "parameter",
      "stages",
    ),
  );
  TestValidator.predicate(
    "stages out of clock order are refused",
    refused(
      () =>
        AutoMovieMotionHumanReach.arm(context, {
          ...props,
          stages: [
            { type: "goal", goal, start: "release" },
            { type: "goal", goal, start: "contact" },
          ],
        }),
      "parameter",
      "stages",
    ),
  );
}

function refused(run: () => unknown, kind: string, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === kind &&
      error.axis === axis
    );
  }
}
