import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeCookingPot,
} from "@automovie/archetypes";
import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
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
import { panToss } from "../../../../../packages/motions/src/tasks/internal/panToss";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { standRelaxed } from "../../../../../packages/motions/src/compose/locomotion/standRelaxed";
import { HumanColliderPlacement } from "../../../../../packages/motions/src/posture/internal/HumanColliderPlacement";

/**
 * A performer holding a prop from the film's start stands in the carrying
 * posture: the holding arm's elbow is flexed by the `carry.elbow` default with
 * the forearm ahead, and its upper arm is abducted from the stance's relaxed
 * arm only as far as that forearm and the hand need to stand clear of the body,
 * so the first action that moves the arm enters with it clear of the body.
 *
 * Scenarios, on an m-average performer at the origin facing +Z:
 *
 * 1. Holding a saucepan by its handle in the right hand, the first action's entry
 *    posture has the right upper arm at the relaxed arm's flexion and twist and
 *    at least its abduction, the right elbow at `carry.elbow` and the left arm
 *    relaxed; at the film's start the right forearm and hand stand clear of the
 *    rest of the body by their exact convex distance (the relaxed abduction
 *    left the forearm across the waist).
 * 2. A two-toss pan toss entered from that posture plans and passes the take
 *    audit.
 * 3. A carton held by its left side handle in the left hand is put down ahead and
 *    the take passes the audit.
 */
export async function test_motions_perform_initial_hold_stance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const relaxed: ReturnType<typeof standRelaxed> = standRelaxed(body);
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
  const upper: readonly [number, number, number] = entry.rightUpperArm!;
  const rest: readonly [number, number, number] = relaxed.rightUpperArm!;
  TestValidator.equals(
    "the holding upper arm keeps the relaxed flexion and twist, the elbow carries",
    [upper[0], upper[2], entry.rightLowerArm, entry.leftUpperArm],
    [rest[0], rest[2], [elbow, 0, 0], relaxed.leftUpperArm],
  );
  TestValidator.predicate(
    "the holding upper arm is abducted at least as far as the relaxed arm",
    upper[1] >= rest[1],
  );
  const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, tossed.bones("cook", 0));
  let least: number = Infinity;
  for (const a of placed)
    if (a.bone === "rightLowerArm" || a.bone === "rightHand")
      for (const b of placed)
        if (!HOLDING.test(b.bone) && b.bone !== "rightShoulder")
          for (const sa of a.shapes)
            for (const sb of b.shapes)
              least = Math.min(
                least,
                AutoMovieEnginePhysics.physicalShapePairDistance(
                  a.pose,
                  sa,
                  b.pose,
                  sb,
                ),
              );
  TestValidator.predicate(
    "the holding forearm and hand stand clear of the body at the start",
    least >= 0,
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

/* The right holding arm's own segments: the upper arm, forearm, hand and digits. */
const HOLDING: RegExp =
  /^right(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;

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
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [prop],
    laws: [panToss as IAutoMovieMotionHumanActionLaw],
    composition,
  });
}
