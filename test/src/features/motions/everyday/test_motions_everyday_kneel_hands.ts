import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKneel,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { kneel } from "../../../../../packages/motions/src/everyday/internal/kneel";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** How close a resting palm lies to its place, metres. */
const TOLERANCE: number = 0.02;

/**
 * A kneel's hands rest on the thighs above the knees once the body settles:
 * on both knees each hand on its own thigh, on one knee only the raised leg's
 * hand, the kneeling thigh standing upright with its knee on the floor.
 *
 * On an m-average performer standing at the origin facing +Z, staying down:
 *
 * 1. Kneeling on the right knee, at `settled` the left palm lies within 20 mm
 *    of the left thigh's `aboveKnee` place, read by the frame owner on the
 *    same posture, and the right palm is farther than that from the right
 *    thigh's place: that arm hangs.
 * 2. Kneeling on both knees upright, both palms lie within 20 mm of their
 *    thighs' places.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the postures, which hands rest and where.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the kneel law on a stored body and reads the displayed palms on the settled posture.
 * @evidence contracts/development/testing.md#independent-expectations The place is the frame owner's `aboveKnee`, read independently of the law on the same posture.
 */
export async function test_motions_everyday_kneel_hands(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function gaps(params: IAutoMovieMotionHumanKneel.IParams): Record<AutoMovieHumanSide, number> {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
      motionActionContext(body, params);
    const plan: IAutoMovieMotionHumanActionPlan = kneel.plan(context);
    const seconds: number = instant(plan, "settled");
    const bones = poseBones(body, resolveHumanPosture(body, plan.posture(seconds)));
    function gap(side: AutoMovieHumanSide): number {
      const place: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
        target: { type: "place", name: "aboveKnee", side },
        seconds,
        before: (s: number) => plan.posture(s),
      }).position;
      return distance(HumanHand.frame(body, bones, side, "palm").point, place);
    }
    return { left: gap("left"), right: gap("right") };
  }
  const one: Record<AutoMovieHumanSide, number> = gaps({
    kind: "one",
    knee: "right",
    rise: false,
  });
  TestValidator.predicate(
    "on one knee the raised leg's palm rests on its thigh and the other hangs",
    one.left < TOLERANCE && one.right > TOLERANCE,
  );
  const both: Record<AutoMovieHumanSide, number> = gaps({ kind: "both", rise: false });
  TestValidator.predicate(
    "on both knees both palms rest on their thighs",
    both.left < TOLERANCE && both.right < TOLERANCE,
  );
}

/*
 * A plan event's second.
 */
function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}

/*
 * The distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
