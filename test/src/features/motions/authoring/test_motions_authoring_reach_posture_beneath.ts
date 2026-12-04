import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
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
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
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
  const crouch: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: "end",
      depth: { type: "knee", degrees: 100 },
      pitch: 30,
    });
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const upright = AutoMovieMotionHumanAuthoring.over(context, [base]);
  const lowered = AutoMovieMotionHumanAuthoring.over(context, [base, crouch]);
  function reach(owner: IAutoMovieMotionHumanActionContext) {
    return AutoMovieMotionHumanReach.arm(owner, {
      phases,
      side: "right",
      stages: [
        {
          type: "goal",
          goal: { effector: { type: "hand", side: "right" }, target: thigh },
          start: "contact",
          end: "release",
        },
      ],
      start: "start",
      back: "end",
      recourse: [],
      shape: "flat",
    });
  }
  const denied = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    reach(upright),
  );
  TestValidator.predicate(
    "standing, the thigh rest is refused",
    denied?.kind === "reach" && denied.axis === "stages[0].goal.target",
  );
  const admitted = reach(lowered);
  TestValidator.predicate(
    "the crouch brings the thigh within reach of the right hand",
    admitted.tracks.some(
      (track) => track.type === "limb" && track.limb === "rightArm",
    ),
  );
  const bearing = AutoMovieMotionHumanBearing.bear(lowered, {
    phases,
    effector: { type: "hand", side: "right" },
    target: thigh,
    start: "contact",
    end: "release",
  });
  TestValidator.predicate(
    "the own thigh can bear the right hand over the crouch",
    bearing.contacts.some((contact) => contact.part === "rightHand"),
  );
}
