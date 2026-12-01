import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanActions,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertHumanRestContacts } from "../../internal/assertHumanRestContacts";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A rest moves each named hand onto its place on the performer's own body, both
 * hands arriving together, and holds there; a hand at `side` stays put, and
 * places that cannot be held together are refused.
 *
 * Scenarios on an m-average performer standing at the origin facing +Z and
 * holding for 1 s:
 *
 * 1. For pockets and hips, clasped in front or behind, behind the head, and the
 *    chin on both fists or a single fist, every moving hand's laid surface lies
 *    within 15 mm of its goal frame's origin (`restGoal` read through
 *    `AutoMovieMotionHumanFrame.at` on the planned posture) at `placed` and
 *    halfway through the hold: both hands arrive at the one `placed` instant
 *    and stay.
 * 2. `placed` falls the hold before the end.
 * 3. Both hands at `side`: neither palm moves more than 1 mm.
 * 4. Refusals on `rest`: crossed arms named for the left hand only, and
 *    `elbowSupport` without the other hand at `chinRest`; and on `hold`, a hold
 *    of 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each place pair, the shared arrival, the hold, the still side and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the displayed hand surfaces on the resolved posture.
 * @evidence contracts/development/testing.md#independent-expectations Each place is the frame target named by the place's anatomy, read by the frame owner on the same posture, not by the law.
 */
export async function test_motions_everyday_rest(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  assertHumanRestContacts(body, [
    ["pocket", "hip"],
    ["claspedFront", "claspedFront"],
    ["claspedBehind", "claspedBehind"],
    ["behindHead", "behindHead"],
    ["chinRest", "chinRest"],
    ["side", "chinRest"],
  ]);

  const still: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanActions.rest.plan(
      motionActionContext(body, { left: "side", right: "side", hold: 1 }),
    );
  const finish = motionActionContext.display(
    body,
    still.posture(still.duration),
  );
  const start = motionActionContext.display(body, still.posture(0));
  for (const side of ["left", "right"] as const) {
    const palm: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "hand", side, surface: "palm" },
      target: { type: "root" },
    };
    TestValidator.predicate(
      `${side} hand at the side stays`,
      AutoMovieEngineVector3.distance(
        assertHumanRestContacts.surface(body, start.bones, palm),
        assertHumanRestContacts.surface(body, finish.bones, palm),
      ) < 0.001,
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
    AutoMovieMotionHumanActions.rest.plan(motionActionContext(body, params));
    return false;
  } catch (error: unknown) {
    return error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
  }
}
