import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanShiftStandingWeight,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { shiftStandingWeight } from "../../../../../packages/motions/src/everyday/internal/shiftStandingWeight";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** Rounding of a few metres in binary64 after a minimum-jerk ramp. */
const ROUNDING: number = 1e-9;

/** How far a planted foot may drift, metres: the plant tolerance of 3 mm. */
const PLANT: number = 0.003;

/**
 * A standing weight shift travels the hips sideways by the authored distance
 * over planted feet, holds, and returns when asked; a shift past the feet is
 * refused.
 *
 * On an m-average performer standing at the origin facing +Z:
 *
 * 1. Shifting 0.04 m left over 0.8 s with no return: `shifted` falls at
 *    0.8 s, the root has moved 0.04 m along +X there and at the end, read
 *    against the quiet stand's seeded sway on the same context, and neither
 *    foot has moved more than 3 mm.
 * 2. Shifting 0.04 m right, holding 0.5 s and returning over 0.6 s: `shifted`
 *    at 0.8 s, `release` at 1.3 s and `returned` at 1.9 s, the root 0.04 m
 *    along -X at `release` and back where it started at the end.
 * 3. Determinism: sampling the first plan backward gives the same roots as
 *    forward.
 * 4. Refusals: a 0.5 m shift, past the average stance's half width, on `by`;
 *    a zero distance on `by`; a negative hold on `hold`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the travel, its events, the planted feet, the return and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the root and the solved feet on the planned postures.
 * @evidence contracts/development/testing.md#independent-expectations The travel is the authored distance along the performer's left; the events are the authored times summed; the feet are compared with their entry places.
 */
export async function test_motions_everyday_shift_standing_weight(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    params: IAutoMovieMotionHumanShiftStandingWeight,
  ): IAutoMovieMotionHumanActionPlan {
    return shiftStandingWeight.plan(motionActionContext(body, params));
  }
  // The stand under the shift, on the same context, sways the root by the
  // same seeded path; the shift is read against it.
  const context = motionActionContext(body, { by: 0.04 });
  const stand: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.stand(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "all", length: 3, fixed: true }],
    }),
  });
  function root(p: IAutoMovieMotionHumanActionPlan, seconds: number): IAutoMovieVector3 {
    const at: IAutoMovieVector3 = p.posture(seconds).root;
    const sway: IAutoMovieVector3 = stand.posture(seconds).root;
    return { x: at.x - sway.x, y: at.y - sway.y, z: at.z - sway.z };
  }
  function feet(p: IAutoMovieMotionHumanActionPlan, seconds: number): IAutoMovieVector3[] {
    const bones = poseBones(body, resolveHumanPosture(body, p.posture(seconds)));
    return [bones.get("leftFoot")!.worldPosition, bones.get("rightFoot")!.worldPosition];
  }

  const held: IAutoMovieMotionHumanActionPlan = plan({ by: 0.04 });
  const start: IAutoMovieVector3 = root(held, 0);
  TestValidator.predicate(
    "shifted at the transfer's end",
    Math.abs(instant(held, "shifted") - 0.8) < ROUNDING,
  );
  for (const seconds of [0.8, held.duration])
    TestValidator.predicate(
      `the hips 0.04 m left at ${seconds} s`,
      Math.abs(root(held, seconds).x - start.x - 0.04) < ROUNDING &&
        Math.abs(root(held, seconds).z - start.z) < ROUNDING,
    );
  const entered: IAutoMovieVector3[] = feet(held, 0);
  const shifted: IAutoMovieVector3[] = feet(held, held.duration);
  TestValidator.predicate(
    "the feet stay planted",
    [0, 1].every((i: number): boolean => distance(entered[i]!, shifted[i]!) <= PLANT),
  );

  const back: IAutoMovieMotionHumanActionPlan = plan({
    by: -0.04,
    hold: 0.5,
    returnSeconds: 0.6,
  });
  TestValidator.predicate(
    "the return's events",
    Math.abs(instant(back, "shifted") - 0.8) < ROUNDING &&
      Math.abs(instant(back, "release") - 1.3) < ROUNDING &&
      Math.abs(instant(back, "returned") - 1.9) < ROUNDING,
  );
  TestValidator.predicate(
    "the hips 0.04 m right at release and back at the end",
    Math.abs(root(back, 1.3).x - root(back, 0).x + 0.04) < ROUNDING &&
      distance(root(back, back.duration), root(back, 0)) < ROUNDING,
  );

  const seconds: number[] = [0, 0.2, 0.4, 0.6, 0.8];
  TestValidator.equals(
    "sampled backward as forward",
    JSON.stringify([...seconds].reverse().map((s: number) => root(held, s)).reverse()),
    JSON.stringify(seconds.map((s: number) => root(held, s))),
  );

  for (const [params, axis] of [
    [{ by: 0.5 }, "by"],
    [{ by: 0 }, "by"],
    [{ by: 0.04, hold: -1 }, "hold"],
  ] as const)
    TestValidator.equals(`refused on ${axis}`, refusal(() => plan(params)), axis);
}

/*
 * The axis a call is refused on, or null when it is not.
 */
function refusal(call: () => unknown): string | null {
  try {
    call();
    return null;
  } catch (error: unknown) {
    return error instanceof AutoMovieMotionHumanRefusal ? error.axis : "other";
  }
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
