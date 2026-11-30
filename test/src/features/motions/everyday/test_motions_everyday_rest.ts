import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRest,
  IAutoMovieMotionEvent,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { rest } from "../../../../../packages/motions/src/everyday/internal/rest";
import { restGoal } from "../../../../../packages/motions/src/everyday/internal/restGoal";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** How close a laid hand surface must lie to its place, metres. */
const TOLERANCE: number = 0.015;

/**
 * A rest moves each named hand onto its place on the performer's own body,
 * both hands arriving together, and holds there; a hand at `side` stays put,
 * and places that cannot be held together are refused.
 *
 * On an m-average performer standing at the origin facing +Z, holding 1 s:
 *
 * 1. For each pair of places (pockets and hips; crossed arms; clasped in front
 *    and behind; behind the head; the chin on both fists; the chin on one fist
 *    with the other palm under its elbow; the chin on one fist alone), every
 *    moving hand's laid surface lies within 15 mm of its goal frame's origin
 *    (`restGoal` read through `AutoMovieMotionHumanFrame.at` on the planned
 *    posture) at `placed` and halfway through the hold: both hands arrive at
 *    the one `placed` instant and stay.
 * 2. `placed` falls the hold before the end.
 * 3. Both hands at `side`: neither palm moves more than 1 mm.
 * 4. Refusals on `rest`: crossed arms named for the left hand only, and
 *    `elbowSupport` without the other hand at `chinRest`; and on `hold`, a
 *    hold of 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each place pair, the shared arrival, the hold, the still side and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the displayed hand surfaces on the resolved posture.
 * @evidence contracts/development/testing.md#independent-expectations Each place is the frame target named by the place's anatomy, read by the frame owner on the same posture, not by the law.
 */
export async function test_motions_everyday_rest(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pairs: readonly [IAutoMovieMotionHumanRest.Place, IAutoMovieMotionHumanRest.Place][] = [
    ["pocket", "hip"],
    ["crossed", "crossed"],
    ["claspedFront", "claspedFront"],
    ["claspedBehind", "claspedBehind"],
    ["behindHead", "behindHead"],
    ["chinRest", "chinRest"],
    ["chinRest", "elbowSupport"],
    ["side", "chinRest"],
  ];
  for (const [left, right] of pairs) {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams> =
      motionActionContext(body, { left, right, hold: 1 });
    const plan: IAutoMovieMotionHumanActionPlan = rest.plan(context);
    const placed: number = instant(plan, "placed");
    TestValidator.predicate(
      `${left}/${right} holds the hold`,
      Math.abs(plan.duration - placed - 1) < 1e-6,
    );
    for (const seconds of [placed, placed + 0.5])
      for (const side of ["left", "right"] as const) {
        const goal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
          body,
          side,
          { left, right },
        );
        if (goal === undefined) continue;
        const place: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
          target: goal.target,
          seconds,
          before: (s: number) => plan.posture(s),
        }).position;
        TestValidator.predicate(
          `${left}/${right} ${side} at its place at ${seconds.toFixed(2)} s`,
          distance(surface(body, plan, goal, seconds), place) < TOLERANCE,
        );
      }
  }

  const still: IAutoMovieMotionHumanActionPlan = rest.plan(
    motionActionContext(body, { left: "side", right: "side", hold: 1 }),
  );
  for (const side of ["left", "right"] as const) {
    const palm: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "hand", side, surface: "palm" },
      target: { type: "root" },
    };
    TestValidator.predicate(
      `${side} hand at the side stays`,
      distance(surface(body, still, palm, 0), surface(body, still, palm, still.duration)) <
        0.001,
    );
  }

  for (const [params, axis] of [
    [{ left: "crossed" }, "rest"],
    [{ left: "elbowSupport", right: "side" }, "rest"],
    [{ hold: 0 }, "hold"],
  ] as const)
    TestValidator.predicate(
      `refused on ${axis}: ${JSON.stringify(params)}`,
      refused(body, params, axis),
    );
}

/*
 * Whether planning a rest with the parameters is refused on the axis.
 */
function refused(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanRest.IParams,
  axis: string,
): boolean {
  try {
    rest.plan(motionActionContext(body, params));
    return false;
  } catch (error: unknown) {
    return error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
  }
}

/*
 * A goal's effector surface on the plan's resolved posture at a second, world.
 */
function surface(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  goal: IAutoMovieMotionHumanEffectorGoal,
  seconds: number,
): IAutoMovieVector3 {
  const effector = goal.effector;
  if (effector.type !== "hand") throw new Error("A rest lays a hand");
  const side: AutoMovieHumanSide = effector.side;
  const bones = poseBones(body, resolveHumanPosture(body, plan.posture(seconds)));
  return HumanHand.frame(body, bones, side, effector.surface ?? "palm").point;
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
