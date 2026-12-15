import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparePickUpClearance } from "./preparePickUpClearance";

test("checks the displayed fingers on the film clock and excludes an abandoned grip", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 8 });
  const still: IAutoMovieResolvedBones = preparePoseBones(body)(context.entry.pose);
  const by: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    still[AutoMovieCoreBoneIndex.chest]!.worldPosition,
    still[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
  );
  const blocked: IAutoMovieResolvedBones = still.map((bone) =>
    bone !== undefined && /^left(Hand|Index|Little|Ring|Middle|Thumb)/.test(bone.bone)
      ? { ...bone, worldPosition: AutoMovieCoreVector3.add(bone.worldPosition, by) }
      : bone,
  );
  const { verifyDisplayed } = preparePickUpClearance(context, "left", 1, 1.1, 1.5, 2);
  const visits: number[] = [];
  function bind(): (t: number) => IAutoMovieResolvedBones {
    return (t: number): IAutoMovieResolvedBones => {
      visits.push(t);
      return t === 9 ? blocked : still;
    };
  }
  const failure = verifyDisplayed(bind, { start: 8, end: 10 });
  assert.equal(failure?.length, 1);
  assert.equal(failure?.[0]?.location?.filmTime, 9);
  assert.match(failure![0]!.reason, /closure .* into .*mm reference/);
  const maximum: number = prepareArm(body, "left", undefined, AutoMovieCoreFilmTolerance.SELF)(blocked);
  assert.ok(maximum > 0);
  assert.equal(failure![0]!.value, maximum);
  visits.length = 0;
  assert.equal(verifyDisplayed(bind, { start: 8, end: 8.8 }), undefined);
  assert.ok(visits.every((t: number): boolean => t >= 8 && t < 8.8));
  assert.equal(visits.at(-1), AutoMovieCoreMath.adjacentFloat64(8.8, false));
  visits.length = 0;
  assert.equal(verifyDisplayed(bind, { start: 9.5, end: 10 }), undefined);
  assert.equal(visits.at(-1), AutoMovieCoreMath.adjacentFloat64(10, false));
});
