import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Reach is judged on the posture beneath a goal, not on the entry posture.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * (0.8 s approach, 0.6 s hold, 0.8 s release), the right palm sent onto the
 * front of the right thigh just above the knee (a segment at 0.9 of the
 * thigh, its front face) from `contact` to `release`:
 *
 * 1. Standing, with `recourse: []`, the goal is refused with `reach` on
 *    `stages[0].goal.target`: the knee lies beyond the arm from an upright
 *    shoulder.
 * 2. With the act's own crouch to 100 degrees of knee flexion, the trunk
 *    inclined 30 degrees, from `start` to `end`, Reach refuses nothing on
 *    the same goal's reach with `recourse: []`: it judges the posture beneath.
 * 3. `Bearing.bear` on the same thigh at the crouch, with no recourse stated,
 *    climbs no recourse rung: a goal on the performer's own body climbs none.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the standing refusal, the crouched admission and the bear case.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts through the owners and reads whether planning refuses.
 * @evidence contracts/development/testing.md#independent-expectations The knee's place below an upright shoulder exceeds an arm's length, and a 100-degree crouch lowers the shoulder toward it.
 */
export async function test_motions_authoring_reach_posture_beneath(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.8, hold: 0.6, release: 0.8 },
  );
  const thigh: IAutoMovieMotionFrameTarget = {
    type: "segment",
    link: "rightUpperLeg",
    share: 0.9,
    face: "front",
  };
  const crouch: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      from: "start",
      to: "end",
      depth: { type: "knee", degrees: 100 },
      pitch: 30,
    });
  function composed(parts: readonly IAutoMovieMotionHumanAuthoring.IPart[]): void {
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts,
    }).posture(phases.at("contact"));
  }
  const reach: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.arm(context, {
      phases,
      side: "right",
      stages: [
        {
          type: "goal",
          goal: { effector: { type: "hand", side: "right" }, target: thigh },
          at: "contact",
          until: "release",
        },
      ],
      from: "start",
      back: "end",
      recourse: [],
      shape: "flat",
    });
  let standing: boolean = false;
  try {
    composed([reach]);
  } catch (error) {
    standing =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === "stages[0].goal.target";
  }
  TestValidator.predicate("standing, the thigh rest is refused", standing);
  // Reach's own judgment: the composed act refuses nothing on the goal's
  // reach. A refusal below it (the planner's) is not Reach's to judge here.
  function reachRefusal(parts: readonly IAutoMovieMotionHumanAuthoring.IPart[]): boolean {
    try {
      composed(parts);
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "stages[0].goal.target"
      );
    }
  }
  TestValidator.predicate(
    "at the crouch, Reach admits the same rest",
    !reachRefusal([crouch, reach]),
  );
  let climbed: string = "";
  try {
    composed([
      crouch,
      AutoMovieMotionHumanBearing.bear(context, {
        phases,
        effector: { type: "hand", side: "right" },
        target: thigh,
        from: "contact",
        to: "release",
      }),
    ]);
  } catch (error) {
    climbed = error instanceof Error ? error.message : String(error);
  }
  TestValidator.predicate(
    "a bear on the own thigh at the crouch climbs no recourse rung",
    !climbed.includes("recourse") &&
      !climbed.includes("stages[0].goal.target"),
  );}
