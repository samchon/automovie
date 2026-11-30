import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeCookingPot,
} from "@automovie/archetypes";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { panToss } from "../../../../../packages/motions/src/tasks/internal/panToss";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A performer holding a prop from the film's start stands in the carrying
 * posture: the holding arm's upper arm hangs as the stance's relaxed arm does,
 * clear of the trunk and thighs, and only its elbow is flexed by the
 * `carry.elbow` default, so the first action that moves the arm enters with it
 * clear of the body.
 *
 * Scenarios, on an m-average performer at the origin facing +Z:
 *
 * 1. Holding a saucepan by its handle in the right hand, the first action's entry
 *    posture has the right upper arm at the body's relaxed angles, the right
 *    elbow at `carry.elbow` and the left arm relaxed.
 * 2. A two-toss pan toss entered from that posture plans and passes the take
 *    audit.
 * 3. A carton held by its left side handle in the left hand is put down ahead and
 *    the take passes the audit.
 */
export async function test_motions_perform_initial_hold_stance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const relaxed: ReturnType<typeof stand.relaxed> = stand.relaxed(body);
  const carry = AutoMovieMotionHumanDefaults.ENTRIES["carry.elbow"].value;
  const elbow: number = typeof carry === "number" ? carry : NaN;

  // 1. The carrying posture.
  const pan: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "pan",
      AutoMovieArchetypeCookingPot.create({ kind: "saucepan" }),
      { at: { x: 0, y: 0.9, z: 0.45 }, yaw: 0 },
    ),
    held: { subject: "cook", side: "right", site: "handle" },
  };
  const tossed: AutoMovieMotionHumanPerformance = perform(
    body,
    "cook",
    pan,
    AutoMovieMotionHumanChain.subject("cook").registered("panToss", {
      prop: "pan",
      tosses: 2,
    }).node,
  );
  const entry: IAutoMovieMotionHumanPosture["joints"] =
    tossed.segments("cook")[0]!.context.entry.posture.joints;
  TestValidator.equals(
    "the holding upper arm hangs relaxed and the elbow carries",
    [entry.rightUpperArm, entry.rightLowerArm, entry.leftUpperArm],
    [relaxed.rightUpperArm, [elbow, 0, 0], relaxed.leftUpperArm],
  );

  // 2. The pan toss from it.
  assertTakeClean("the pan toss from a pan held since the start", tossed);

  // 3. The carton put down.
  const carton: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "carton",
      AutoMovieArchetypeBox.create({
        width: 0.43,
        height: 0.33,
        depth: 0.36,
        sideHandles: true,
      }),
      { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
    ),
    held: { subject: "mover", side: "left", site: "left" },
  };
  assertTakeClean(
    "the carton held since the start put down",
    perform(
      body,
      "mover",
      carton,
      AutoMovieMotionHumanChain.subject("mover").putDown({
        prop: "carton",
        hand: "left",
        to: { x: 0.32, y: 0.86, z: 0.37 },
      }).node,
    ),
  );
}

/* One performer at the origin facing +Z with one prop, the pan toss law registered. */
function perform(
  body: IAutoMovieMotionHumanBody,
  subject: string,
  prop: IAutoMovieMotionHumanProp,
  composition: IAutoMovieComposition,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "initial-hold",
    performers: [
      {
        subject,
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { level: "trained" },
      },
    ],
    props: [prop],
    laws: [panToss as IAutoMovieMotionHumanActionLaw],
    composition,
  });
}
