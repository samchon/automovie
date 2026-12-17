import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanPostureShort } from "../../jump/prepareHumanPostureShort";
import { PREPARE_WALK_REACH_SWING_EASE } from "../../locomotion/PREPARE_WALK_REACH_SWING_EASE";
import { WALK_REACH_FADE } from "../../locomotion/WALK_REACH_FADE";
import { WALK_REACH_SHORT_KNEE } from "../../locomotion/WALK_REACH_SHORT_KNEE";
import { prepareWalkReachSwingSaturate } from "../../locomotion/prepareWalkReachSwingSaturate";
import { walkRootDistalShare } from "../../locomotion/walkRootDistalShare";
import { prepareHumanAdaptiveKnots } from "../../posture-curves/prepareHumanAdaptiveKnots";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { polynomialThroughReads } from "../../prepared-tracks/polynomialThroughReads";
import { WALK_NATIVE_SWING_LIFT } from "../../walk-foot-contacts/WALK_NATIVE_SWING_LIFT";
import type { IHumanWalkPlan } from "../../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";
import { type IHumanWalkBearing } from "../IHumanWalkBearing";
import { type IHumanWalkFootTracks } from "../IHumanWalkFootTracks";
import { LEAST } from "./LEAST";

/**
 * Lower the pelvis against the actual rocker and swing ankles before closing
 * either leg. This is the order used in ozz-animation's foot_ik sample
 * (UpdatePelvisOffset before UpdateFootIK). The shared reach equation sets the
 * vertical allowance. The pelvis rises from one double support to the next
 * only by the body's share of normal walking's vertical excursion, as in
 * prepareWalkSupportHeight. The native curve keeps the original travel.
 */
export function reachableRoot(
  body: IAutoMovieMotionHumanActionContext["body"],
  plan: IHumanWalkPlan,
  root: IAutoMovieMotionHumanPreparedRoot,
  position: (t: number) => IAutoMovieVector3,
  hips: readonly ((t: number) => IAutoMovieVector3)[],
  feet: readonly IHumanWalkFootTracks[],
): IAutoMovieMotionHumanPreparedRoot {
  const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> =
    prepareHumanPostureShort(body)(LEAST);
  const ankles: ((t: number) => IAutoMovieVector3)[] = feet.map(
    ({ position }: IHumanWalkFootTracks) => prepareReadPreparedVector(position),
  );
  const start: number = root.position.times[0]!;
  const end: number = root.position.times.at(-1)!;
  const supports: number[] = [
    start,
    ...plan.steps.map(({ lands }: IHumanWalkStep): number => start + lands),
  ];
  const { thigh, shank }: typeof body.measure = body.measure;
  function span(knee: number): number {
    return Math.sqrt(
      thigh ** 2 +
        shank ** 2 +
        2 * thigh * shank * Math.cos(knee * AutoMovieCoreQuaternion.DEG2RAD),
    );
  }
  const reach: (distance: number) => number = prepareWalkReachSwingSaturate(
    span(WALK_REACH_SHORT_KNEE + PREPARE_WALK_REACH_SWING_EASE),
    span(WALK_REACH_SHORT_KNEE),
  );
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  function drop(t: number, step?: IHumanWalkStep): number {
    const weight: number =
      step === undefined
        ? 0
        : share(
            Math.min(t - start - step.lifts, start + step.lands - t) /
              ((step.lands - step.lifts) * WALK_REACH_FADE),
          );
    const swinging: number = step?.side === "left" ? 0 : 1;
    return Math.max(
      0,
      ...hips.map((hip, i): number => {
        const h: IAutoMovieVector3 = hip(t);
        const a: IAutoMovieVector3 = ankles[i]!(t);
        const hard: number = short(h, a);
        if (weight === 0 || i !== swinging) return hard;

        // At small knee angles the cosine-law bend changes rapidly with reach.
        // Give the swinging leg the existing soft extension band before it
        // reaches that straight configuration. Lower only the shared pelvis,
        // leaving the foot's timed path and its landing socket fixed.
        const x: number = h.x - a.x;
        const y: number = h.y - a.y;
        const z: number = h.z - a.z;
        const distance: number = Math.hypot(x, y, z);
        const softened: number = reach(distance);
        const horizontal: number = x * x + z * z;
        if (softened >= distance || softened * softened <= horizontal)
          return hard;
        return Math.max(
          hard,
          weight * (y - Math.sqrt(softened * softened - horizontal)),
        );
      }),
    );
  }
  const places: IAutoMovieVector3[] = supports.map(position);
  const drops: number[] = supports.map((t: number): number => drop(t));
  const heights: number[] = places.map(
    (place: IAutoMovieVector3, i: number): number => place.y - drops[i]!,
  );
  // The excursion comes from forward walking. A backward swing still uses
  // the reach of its own track, in the pelvis frame that set its thigh bound.
  const forward: boolean[] = plan.steps.map(
    ({ heading }: IHumanWalkStep, i: number): boolean => {
      const x: number = places[i + 1]!.x - places[i]!.x;
      const z: number = places[i + 1]!.z - places[i]!.z;
      const yaw: number = heading * AutoMovieCoreQuaternion.DEG2RAD;
      return x * Math.sin(yaw) + z * Math.cos(yaw) >= 0;
    },
  );
  const find: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      supports.length,
      (i: number): number => supports[i]!,
      "next",
    );
  // Perry and Burnfield give 4 to 5 cm for the body's centre. Subtract the
  // swinging foot's share so its lift and the pelvis do not both supply it.
  const rise: number =
    0.045 -
    walkRootDistalShare(body) * WALK_NATIVE_SWING_LIFT * body.measure.hipHeight;
  const knots: ReturnType<typeof prepareHumanAdaptiveKnots> =
    prepareHumanAdaptiveKnots({
      start,
      end,
      // A bearing endpoint and the ankle key at that same instant can differ
      // by one binary64 step after adding the action offset. Such a span
      // makes the minimum-jerk fit singular at neighbouring keys.
      generatedTimes: true,
      requiredTimes: [
        ...root.position.times,
        // The ankle can reach its extension limit between bearing changes.
        // Constrain the pelvis at the same knots that define its path.
        ...feet.flatMap(({ position }: IHumanWalkFootTracks): number[] => [...position.times]),
        ...feet.flatMap(
          ({ bearing }: IHumanWalkFootTracks): number[] =>
            bearing.flatMap(
              ({ start: on, end: off }: IHumanWalkBearing): number[] =>
                [start + on, start + off],
            ),
        ),
      ],
      finest: HUMAN_ARM_TRAJECTORY_STEP / 2,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieCoreFilmTolerance.REFINEMENT,
      },
      evaluate: (t: number): readonly number[] => {
        const i: number = find(t);
        if (t === supports[i]!) return [drops[i]!];
        if (t === end) return [drops.at(-1)!];
        if (!forward[i]) return [drop(t)];
        const u: number =
          (t - supports[i]!) / (supports[i + 1]! - supports[i]!);
        const through: number = u * u * (3 - 2 * u);
        const limit: number =
          heights[i]! +
          (heights[i + 1]! - heights[i]!) * through +
          rise * Math.sin(Math.PI * u) ** 2;
        return [Math.max(drop(t, plan.steps[i]!), position(t).y - limit)];
      },
    });
  const coefficients: number[] = [];
  for (let i: number = 1; i < knots.times.length; ++i) {
    const from: number = knots.times[i - 1]!;
    const until: number = knots.times[i]!;
    const span: number = until - from;
    const reads: IAutoMovieVector3[] = Array.from(
      { length: 6 },
      (_: unknown, j: number): IAutoMovieVector3 => {
        const t: number = j === 5 ? until : from + (span * j) / 5;
        const place: IAutoMovieVector3 = position(t);
        return { ...place, y: place.y - knots.trajectory.position(t)[0]! };
      },
    );
    for (const axis of ["x", "y", "z"] as const)
      coefficients.push(
        ...polynomialThroughReads(
          reads.map((p: IAutoMovieVector3): number => p[axis]),
          span,
        ),
      );
  }
  return {
    ...root,
    position: { times: knots.times, width: 3, degree: 5, coefficients },
  };
}
