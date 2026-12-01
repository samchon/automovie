import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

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
  const bones = poseBones(body, context.entry.pose);
  const shoulder: IAutoMovieVector3 = bones.get("rightUpperArm")!.worldPosition;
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
    stages: [{ type: "goal", goal, at: "contact", until: "release" }],
    from: "start",
    back: "end",
  };
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, props);
  TestValidator.predicate(
    "the part writes the right arm, lists no lean and reports its margin",
    part.primitives.length === 1 &&
      JSON.stringify(part.primitives[0]!.channels) ===
        JSON.stringify(["rightArm"]) &&
      part.leans.length === 0 &&
      part.defaults.some((use) => use.key === "reach.margin"),
  );
  const toleranced: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, {
      ...props,
      stages: [
        {
          type: "goal",
          goal: {
            ...goal,
            tolerance: { position: { type: "ball", radius: 0.01 } },
          },
          at: "contact",
          until: "release",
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
  const shaped: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, { ...props, shape: "flat" });
  TestValidator.predicate(
    "a named shape adds the hand's primitive",
    shaped.primitives.length === 2 &&
      JSON.stringify(shaped.primitives[1]!.channels) ===
        JSON.stringify(["rightHand"]),
  );

  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  function palm(seconds: number): IAutoMovieVector3 {
    const placed = poseBones(
      body,
      resolveHumanPosture(body, plan.posture(seconds)).pose,
    );
    return HumanHand.frame(body, placed, "right", "palm", "relaxed").point;
  }
  function wrist(seconds: number): IAutoMovieVector3 {
    return poseBones(body, resolveHumanPosture(body, plan.posture(seconds)).pose)
      .get("rightHand")!.worldPosition;
  }
  const hung: IAutoMovieVector3 = bones.get("rightHand")!.worldPosition;
  TestValidator.predicate(
    "the palm is on the point at the contact, and the arm hangs again at the end",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(palm(phases.at("contact")), point),
    ) < 0.01 &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(wrist(phases.duration), hung),
      ) < 0.01,
  );

  const reach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: "rightArm",
    side: "right",
    target: world(point),
    seconds: 0,
  }).reach;
  const far: IAutoMovieMotionHumanEffectorGoal = {
    ...goal,
    target: world({ x: shoulder.x, y: shoulder.y, z: shoulder.z + 1.3 * reach }),
  };
  const leaning: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, {
      ...props,
      stages: [{ type: "goal", goal: far, at: "contact", until: "release" }],
      recourse: ["lean"],
    });
  TestValidator.predicate(
    "a goal beyond reach lists one lean over the stage",
    leaning.leans.length === 1 &&
      leaning.leans[0]!.from === phases.at("start") &&
      leaning.leans[0]!.at === phases.at("contact") &&
      leaning.leans[0]!.until === phases.at("release") &&
      leaning.leans[0]!.to === phases.at("end"),
  );
  TestValidator.predicate(
    "an empty ladder refuses a goal beyond reach on the posture beneath it",
    refused(
      () =>
        AutoMovieMotionHumanAuthoring.act(context, {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [
            AutoMovieMotionHumanReach.arm(context, {
              ...props,
              stages: [
                { type: "goal", goal: far, at: "contact", until: "release" },
              ],
              recourse: [],
            }),
          ],
        }).posture(phases.at("contact")),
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
            { type: "goal", goal, at: "release" },
            { type: "goal", goal, at: "contact" },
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
