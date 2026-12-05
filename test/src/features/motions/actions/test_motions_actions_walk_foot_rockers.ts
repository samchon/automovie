import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type {
  IWalkStepFootStep,
} from "../../../../../packages/motions/src/internal/walk-step-schedule/IWalkStepFootStep";
import {
  WALK_FOOT_STANCE_HEEL_SHARE,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/WALK_FOOT_STANCE_HEEL_SHARE";
import {
  WALK_FOOT_STANCE_RISE,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/WALK_FOOT_STANCE_RISE";
import {
  WALK_FOOT_STANCE_STRIKE,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/WALK_FOOT_STANCE_STRIKE";
import {
  prepareWalkFootStance,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/prepareWalkFootStance";
import {
  walkFootStanceInstants,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/walkFootStanceInstants";
import {
  walkFootStanceLanding,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/walkFootStanceLanding";
import {
  walkFootStanceSpan,
} from "../../../../../packages/motions/src/internal/walk-foot-contacts/walkFootStanceSpan";
import {
  walkStepFootRockers,
} from "../../../../../packages/motions/src/internal/walk-step-schedule/walkStepFootRockers";
import { HumanFootRotation } from "../../../../../packages/motions/src/internal/foot-support/HumanFootRotation";
import type { IHumanFootOffsetBody } from "../../../../../packages/motions/src/internal/foot-support/IHumanFootOffsetBody";
import { humanFootHeadingPitch } from "../../../../../packages/motions/src/internal/foot-support/humanFootHeadingPitch";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { nclose } from "../../internal/nclose";

/**
 * A stance's rockers hand over at instants its pitch trajectory is knotted at
 * (`walkFootStance.instants`), and a raised gait's closing stance lands heel
 * first with a walking stance's rockers (`walkFootStance.landing`).
 *
 * Scenarios:
 *
 * 1. A walking stance from 1 s to 2 s on a 1 s cruising stance hands over at
 *    1.12 s (the heel rocker's `HEEL_SHARE` end) and 1.5 s (the forefoot
 *    rocker's `PUSH_SHARE` start).
 * 2. A raised cruising stance from 1 s to 1.2 s has no heel rocker: its one
 *    hand-over is the push's start, 1.1 s.
 * 3. A raised opening stance leaving at 0.5 s on a 0.2 s cruising stance has
 *    risen onto its ball at `RISE` (0.3 s) and pushes from 0.4 s.
 * 4. A raised closing stance struck at 2 s at a 0.3 s step period takes a
 *    walking stance of `(2 - 0.8) 0.3 = 0.36` s: its heel is flat at `2 + 0.12
 *    0.36` s, toes-up `STRIKE` at the strike and flat there.
 * 5. A raised stance's push takes over from the held heel with no jump in its
 *    rate: its pitch's left and right rates agree where the push passes the
 *    held pitch, and it holds the heel's pitch at the push's start.
 * 6. The stance a step turn in place lands in stands flat and hands over
 *    nowhere; the opening stance it leaves keeps its own hand-overs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each stance kind's rocker hand-overs, the raised closing stance's walking landing and the push's smooth take-over.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the hand-over, span and landing rules and the stance reader on the stored sole geometry, and the schedule's hand-overs for a flat step turn.
 * @evidence contracts/development/testing.md#independent-expectations Each expected second is its rocker share times the stance length from the strike or before the toe-off, 0.12 and 0.5 of the stance, and 1.2 step periods for a closing landing.
 */
export async function test_motions_actions_walk_foot_rockers(): Promise<void> {
  // 1. A walking stance.
  TestValidator.predicate(
    "a walking stance hands over at its heel rocker's end and push's start",
    same(walkFootStanceInstants(1, 2, 1, 0, false, 1), [1.12, 1.5]),
  );

  // 2. A raised cruising stance.
  TestValidator.predicate(
    "a raised stance hands over only to its push",
    same(walkFootStanceInstants(1, 1.2, 0.2, 20, false, 0.2), [1.1]),
  );

  // 3. A raised opening stance.
  TestValidator.predicate(
    "an opening raised stance rises, then pushes",
    same(walkFootStanceInstants(-Infinity, 0.5, 0.2, 20, false, 0.2), [
      WALK_FOOT_STANCE_RISE,
      0.4,
    ]),
  );

  // 4. A raised closing stance lands as a walking foot does.
  const landing: number = walkFootStanceLanding(0.3);
  const flatAt: number = 2 + WALK_FOOT_STANCE_HEEL_SHARE * landing;
  TestValidator.predicate(
    "a closing landing is a walking stance at the period",
    nclose(landing, 0.36, SECONDS) &&
      nclose(
        walkFootStanceSpan(2, Infinity, 0.15, 20, landing),
        landing,
        SECONDS,
      ) &&
      same(walkFootStanceInstants(2, Infinity, 0.15, 20, false, landing), [
        flatAt,
      ]),
  );
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  rest[AutoMovieEngineBoneIndex.leftFoot] = { x: 0.09, y: 0.08, z: 0 };
  rest[AutoMovieEngineBoneIndex.leftToes] = { x: 0.09, y: 0.02, z: 0.13 };
  const body: IHumanFootOffsetBody = {
    rest,
    surfaces: (await humanFixture("m-average")).surfaces,
  };
  const flat: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.1, y: 0.08, z: 0.3 },
    rotation: HumanFootRotation(0, 0),
  };
  const stance = prepareWalkFootStance(body, "left");
  const closing: (seconds: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
    stance(flat, 0, 2, Infinity, -55, 0.15, 20, false, landing);
  function pitchOf(
    foot: (seconds: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
    seconds: number,
  ): number {
    return humanFootHeadingPitch(foot(seconds).placement.rotation).pitch;
  }
  TestValidator.predicate(
    "the closing heel strikes toes-up and is flat at its hand-over",
    nclose(pitchOf(closing, 2), WALK_FOOT_STANCE_STRIKE, DEGREES) &&
      nclose(pitchOf(closing, flatAt), 0, DEGREES),
  );

  // 5. The push takes over from the held heel smoothly.
  const raised: (seconds: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
    stance(flat, 0, 1, 1.2, -55, 0.2, 20);
  const rise: number = 1.1;
  TestValidator.predicate(
    "the push starts from the held heel",
    nclose(pitchOf(raised, rise), -20, DEGREES),
  );
  // Where the old take-over by `min` met the held pitch: the share at which
  // the push's minimum-jerk curve reached 20 of its 55 degrees.
  let low: number = 0;
  let high: number = 1;
  for (let i: number = 0; i < 50; i++) {
    const middle: number = (low + high) / 2;
    const s: number = 10 * middle ** 3 - 15 * middle ** 4 + 6 * middle ** 5;
    if (s < 20 / 55) low = middle;
    else high = middle;
  }
  const meet: number = rise + ((low + high) / 2) * (1.2 - rise);
  const h: number = 1e-4;
  const left: number = (pitchOf(raised, meet) - pitchOf(raised, meet - h)) / h;
  const right: number = (pitchOf(raised, meet + h) - pitchOf(raised, meet)) / h;
  TestValidator.predicate(
    "the push's rate does not jump",
    Math.abs(right - left) < 0.02 * Math.abs(left),
  );

  // 6. A step turn in place.
  const turned: IWalkStepFootStep = {
    side: "left",
    heelStrike: 1,
    toeOff: 0.7,
    flat,
    heading: 0,
    push: -55,
    inPlace: true,
  };
  TestValidator.predicate(
    "a step turn in place stands flat",
    same(walkStepFootRockers([turned], 0.2, 20, false, 0.36), [
      WALK_FOOT_STANCE_RISE,
      0.6,
    ]),
  );
}

/** Rounding of a few products and sums of seconds. */
const SECONDS: number = 1e-12;

/** Rounding of a pitch read back from a rotation, degrees. */
const DEGREES: number = 1e-9;

/*
 * Whether two lists of seconds agree within rounding.
 */
function same(a: readonly number[], b: readonly number[]): boolean {
  return (
    a.length === b.length &&
    a.every((v: number, i: number): boolean => nclose(v, b[i]!, SECONDS))
  );
}
