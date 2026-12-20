import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { PlaygroundPerformance } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { type AutoMovieMotionHumanPerformance, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { profileFixtures } from "../../build/profileFixtures";
import { profileHumanPlans } from "../../build/profile-human";

/** A whole profile case compiles and poses before it is read. */
const PLAY: number = 600_000;

/** The samples a second each window is read at. */
const RATE: number = 240;

/** The arm's parts, either side. */
const ARM: RegExp = /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/u;

/**
 * The profile cases whose props are taken up by the performer's own pickups
 * before the measured action, read on the inputs the profile measures.
 *
 * Scenarios:
 *
 * 1. Coat a partner, put on a helmet and sweep: no arm passes into the body
 *    while the props are taken up, by the package's tangle verdict at every
 *    sample (Drake's `MinimumDistanceLowerBoundConstraint` reading of every
 *    pair); a hand moved into the chest must fail the same verdict.
 * 2. The jump shot and the layup: the shooter takes the ball up from the
 *    stand and the replanned approach plays; the ball leaves the hand at the
 *    shot's `release` and its flight passes through the authored target, the
 *    zero-scatter launch the shot promises. A target a metre aside must fail.
 */
describe("profile pickups before the measured action", () => {
  const plans = profileHumanPlans();
  for (const name of ["coatPartner", "dressHelmet", "sweep"])
    test(`${name}: no arm passes into the body while the props are taken up`, { timeout: PLAY }, () => {
      const plan = plans.get(name);
      assert.ok(plan?.perform, `${name} is a staged profile case`);
      clear(plan.perform().film, "a");
    });

  const fixtures = profileFixtures();
  for (const name of ["jumpShot", "layup"])
    test(`${name}: the shooter takes the ball up and launches it through the target`, { timeout: PLAY }, () => {
      const composition = fixtures.get(name);
      assert.ok(composition, `${name} is a profile fixture`);
      const built = PlaygroundPerformance.prepare(composition);
      assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
      const { performance } = built.value;
      clear(performance, "a");
      const shot = performance.segments("a").find((segment) => segment.name === name);
      assert.ok(shot, `${name} is performed`);
      const target = (composition.performers[0]!.actions.find((action) => action.name === name)!.params as {
        at: IAutoMovieVector3;
      }).at;
      const release: number = cue(shot, "release");
      const ball = performance.prop("ball");
      const path: IAutoMovieVector3[] = [];
      for (let t: number = release; t <= performance.end; t += 1 / RATE) path.push(ball(t).position);
      path.push(ball(performance.end).position);
      const miss: number = closest(path, target);
      assert.ok(miss <= AutoMovieCoreFilmTolerance.SITE, `the ball passes ${miss} m from the target`);
      assert.ok(closest(path, { ...target, x: target.x + 1 }) > AutoMovieCoreFilmTolerance.SITE,
        "a target a metre aside is read as missed");
    });
});

/** Check that no arm passes into the body during a performer's pickups. */
function clear(performance: AutoMovieMotionHumanPerformance, subject: string): void {
  const entries: IAutoMovieMotionHumanSegment[] = performance
    .segments(subject)
    .filter(({ name }) => name === "pickUp");
  assert.ok(entries.length > 0, `${subject} takes something up`);
  const tangle = AutoMovieMotionHumanVerdicts.prepareTangle(entries[0]!.context.body);
  const bones = performance.bones(subject);
  for (const entry of entries) {
    const steps: number = Math.max(1, Math.ceil((entry.end - entry.offset) * RATE));
    for (let i: number = steps; i >= 0; --i) {
      const t: number = i === steps ? entry.end : entry.offset + ((entry.end - entry.offset) * i) / steps;
      for (const pair of tangle(bones(t)))
        if (ARM.test(pair.a) || ARM.test(pair.b))
          assert.ok(pair.depth <= AutoMovieCoreFilmTolerance.SELF, `${pair.a} in ${pair.b} by ${pair.depth} m at ${t} s`);
    }
  }
  const posed: IAutoMovieResolvedBones = bones(cue(entries[0]!, "gripClosed"));
  for (const side of ["left", "right"] as const)
    assert.ok(
      tangle(sunk(posed, side)).some(
        ({ a, b, depth }) => (a === `${side}Hand` || b === `${side}Hand`) && depth > AutoMovieCoreFilmTolerance.SELF,
      ),
      `the tangle verdict sees the ${side} hand in the chest`,
    );
}

/** The bones with one hand moved to the chest's origin. */
function sunk(bones: IAutoMovieResolvedBones, side: AutoMovieHumanSide): IAutoMovieResolvedBones {
  const hand: number = AutoMovieGeometryBoneIndex[`${side}Hand`];
  const moved: (IAutoMovieResolvedBone | undefined)[] = [...bones];
  moved[hand] = { ...bones[hand]!, worldPosition: bones[AutoMovieGeometryBoneIndex.chest]!.worldPosition };
  return moved;
}

/** The film second of a segment's named event. */
function cue(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = segment.motion.events.find((candidate) => candidate.name === name);
  assert.ok(event, `${segment.name} supplies ${name}`);
  return segment.offset + event.time;
}

/** The least distance from a point to a sampled path, between samples too. */
function closest(path: readonly IAutoMovieVector3[], point: IAutoMovieVector3): number {
  let least: number = Infinity;
  for (let i: number = 1; i < path.length; ++i) {
    const a: IAutoMovieVector3 = path[i - 1]!;
    const chord: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(path[i]!, a);
    const span: number = AutoMovieGeometryVector3.dot(chord, chord);
    const share: number = span === 0
      ? 0
      : Math.min(1, Math.max(0, AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, a), chord) / span));
    const foot: IAutoMovieVector3 = AutoMovieGeometryVector3.add(a, AutoMovieGeometryVector3.scale(chord, share));
    least = Math.min(least, AutoMovieGeometryVector3.distance(foot, point));
  }
  return least;
}
