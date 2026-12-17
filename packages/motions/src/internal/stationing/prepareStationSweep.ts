import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import type { IHumanQuinticSegmentSegment } from "../posture-curves/quintic/IHumanQuinticSegmentSegment";
import { humanQuinticSegmentPrepare } from "../posture-curves/quintic/humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentState } from "../posture-curves/quintic/prepareHumanQuinticSegmentState";
import { HUMAN_SAMPLED_GAP } from "../posture-curves/sampling/HUMAN_SAMPLED_GAP";
import { inspectHumanMargin } from "../prepared-motion-travel/inspectHumanMargin";
import type { ISupportStationClearance } from "./ISupportStationClearance";
import { SUPPORT_STATION_TOLERANCE } from "./SUPPORT_STATION_TOLERANCE";
import { prepareSupportStationSpeed } from "./prepareSupportStationSpeed";

/**
 * Divide each distance by its own relative speed. In these units every
 * remaining room can decrease at most one second per second. The minimum
 * preserves that bound even as the nearest pair changes.
 */
export function prepareStationSweep(
  body: IAutoMovieMotionHumanBody,
  clearance?: ISupportStationClearance,
) {
  const rates = prepareSupportStationSpeed(body);
  const parts = clearance === undefined
    ? []
    : body.tangle.parts.map(({ extent, bone }, i: number) => ({
        bone,
        radius: extent + AutoMovieCoreVector3.length(body.colliders.segments[i]!.offset),
      }));
  const direct = prepareDirectPostureBones(
    body,
    body.skeleton.bones.map(({ bone }) => bone),
  );
  return function inspect(
    start: number, end: number,
    segment: IHumanQuinticSegmentSegment,
    stations: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    pose: (time: number) => IAutoMovieMotionHumanPosture,
    miss: (pose: IAutoMovieResolvedBones) => number,
  ): ReturnType<typeof inspectHumanMargin> {
    const rate = rates(segment);
    const byBone = new Map<string, number>();
    let maximum: number = 0;
    let drift: number = 0;
    function uncertainty(metres: number): void {
      drift = Math.max(drift, metres);
    }
    for (const { bone, radius } of parts) {
      const speed: number = rate(bone, radius, uncertainty);
      maximum = Math.max(maximum, speed);
      byBone.set(bone, Math.max(speed, byBone.get(bone) ?? 0));
    }
    let held: number = 0;
    for (const { bone, point } of stations)
      held =
        Math.max(held, rate(bone, point === undefined ? 0 : AutoMovieCoreVector3.length(point), uncertainty));
    const peak: number = Math.max(held, 2 * maximum);
    if (!Number.isFinite(peak)) {
      const middle: number = (start + end) / 2;
      if (middle - start <= HUMAN_SAMPLED_GAP)
        return { time: middle, margin: 0, uncertain: true };
      // Restrict the very same polynomial. The endpoint jets determine
      // both halves uniquely, without adding any new fitting constraints.
      const state = prepareHumanQuinticSegmentState(segment);
      const split = state(middle - start);
      return inspect(start, middle,
        humanQuinticSegmentPrepare(state(0), split, middle - start),
        stations, pose, miss) ?? inspect(middle, end,
        humanQuinticSegmentPrepare(split, state(segment.end), end - middle),
        stations, pose, miss);
    }
    // Include the penetration audit's nanometre reporting floor and
    // never divide a stationary point's zero margin by zero.
    // Both bodies can move by the projection error at either endpoint
    // and again at the queried interior instant.
    const error: number = 1e-9 + 4 * drift;
    const tiny: number = Math.max(Number.MIN_VALUE, error / (end - start));
    function speed(bone: string): number {
      return Math.max(tiny, byBone.get(bone) ?? maximum);
    }
    const resolution: number = error / Math.max(peak, tiny);
    const room = clearance?.room(speed, Math.max(tiny, maximum), error);
    return inspectHumanMargin(
      start,
      end,
      (time: number, radius: number): number => {
        const displayed: IAutoMovieResolvedBones = direct(pose(time));
        const station: number = (SUPPORT_STATION_TOLERANCE - miss(displayed) - error) / Math.max(held, tiny);
        if (station < 0 || room === undefined) return station;
        return room(time, Math.min(radius, station), () => displayed);
      },
      (a: number, b: number): number => b - a,
      resolution,
    );
  };
}
