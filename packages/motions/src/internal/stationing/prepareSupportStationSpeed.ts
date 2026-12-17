import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreSwingTwistRange,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHumanQuinticSegmentSegment } from "../posture-curves/quintic/IHumanQuinticSegmentSegment";
import { bernstein } from "../prepared-tracks/bernstein";

/**
 * Bound the speed of a material point on a direct joint curve. The convex
 * hull of the derivative controls bounds each axis. A link carries its
 * parent's linear speed plus the parent's angular speed times its length.
 * Bind the rig and its joint gates once for all the intervals of a crossing.
 */
export function prepareSupportStationSpeed(
  body: IAutoMovieMotionHumanBody,
): (segment: IHumanQuinticSegmentSegment) => (
  bone: AutoMovieHumanoidBone, radius: number, error?: (metres: number) => void,
) => number {
  const degrees: number = Math.PI / 180;
  const order = body.skeleton.bones.map(
    ({ bone, constraint, parent, rest }: IAutoMovieBone, i: number) => {
      const limits = AutoMovieCoreKinematics.getConstraint(
        bone,
        constraint ?? null,
      );
      return {
        index: 1 + AutoMovieCoreBoneIndex[bone],
        parent: parent === null ? 0 : 1 + AutoMovieCoreBoneIndex[parent],
        length: AutoMovieCoreVector3.length(rest.translation),
        at: 6 + 3 * i,
        project: prepareProjection(bone, limits),
      };
    },
  );
  return ({ coefficients, end }: IHumanQuinticSegmentSegment) => {
    function speed(at: number): number {
      const powers: readonly number[] = coefficients[at]!;
      const derivative = [
        powers[1]!,
        2 * powers[2]!,
        3 * powers[3]!,
        4 * powers[4]!,
        5 * powers[5]!,
      ];
      let rate: number = 0;
      for (let i: number = 0; i <= 4; ++i)
        rate = Math.max(rate, Math.abs(bernstein(derivative, 4, i)));
      return rate / end;
    }
    // Slot zero carries the root transform before the first bone joint.
    const linear: number[] = [Math.hypot(speed(0), speed(1), speed(2))];
    const angular: number[] = [degrees * (speed(3) + speed(4) + speed(5))];
    const drift: number[] = [0];
    const angle: number[] = [0];
    for (const { index, parent, length, at, project } of order) {
      const flexion: number = speed(at);
      const abduction: number = speed(at + 1);
      const twist: number = speed(at + 2);
      let tolerance: number = 0;
      const turn: number = project(
        flexion,
        abduction,
        twist,
        coefficients,
        at,
        end,
        (error: number): void => {
          tolerance = error;
        },
      );
      drift[index] = drift[parent]! + angle[parent]! * length;
      angle[index] = angle[parent]! + tolerance * degrees;
      linear[index] = linear[parent]! + angular[parent]! * length;
      angular[index] = angular[parent]! + turn * degrees;
    }
    return (
      bone: AutoMovieHumanoidBone,
      radius: number,
      error?: (metres: number) => void,
    ): number => {
      const index: number = 1 + AutoMovieCoreBoneIndex[bone];
      error?.(drift[index]! + angle[index]! * radius);
      return linear[index]! + angular[index]! * radius;
    };
  };

  function prepareProjection(
    bone: AutoMovieHumanoidBone,
    limits: IAutoMovieJointConstraint | null,
  ): Rate {
    if (limits?.swingTwist) {
      const frame = AutoMovieCoreSwingTwistRange.of(bone, body.skeleton);
      if (!frame) return (): number => Infinity;
      const rig = AutoMovieCoreSwingTwistRange.prepare(bone, frame, limits);
      const rotation = AutoMovieCoreKinematics.prepareJointToQuaternion(
        rig.axes,
        rig.frame,
      );
      const read = AutoMovieCoreSwingTwistRange.prepareRead(rig);
      const radius = AutoMovieCoreSwingTwistRange.prepareRadius(rig);
      const table = rig.region.table;
      const interval = limits.swingTwist.twist;
      const minimum: number = Math.min(...table);
      return (f, a, t, q, at, duration): number => {
        const rate: number = f + a + t;
        if (rate === 0) return 0;
        const start = read(
          rotation({
            flexion: q[at]![0]!,
            abduction: q[at + 1]![0]!,
            twist: q[at + 2]![0]!,
          }),
        );
        const arc: number = rate * duration;
        const high: number = start.swing + arc;
        if (high >= 180) return Infinity;
        // Twist is twice the argument of the axial quaternion projection,
        // whose length is cos(swing / 2). A chart cut cannot be crossed.
        const twistTravel: number = arc / Math.cos(high * degrees / 2);
        const twistFree: boolean =
          start.twist - twistTravel >= interval.min &&
            start.twist + twistTravel <= interval.max;
        const seam: number = (interval.min + interval.max) / 2;
        if (!twistFree && Math.abs(start.twist - seam) + twistTravel >= 180)
          return Infinity;
        const twistRate: number = rate / Math.cos(high * degrees / 2);
        if (high <= minimum) return twistFree ? rate : rate + 2 * twistRate;
        const low: number = start.swing - arc;
        if (low <= 0) return Infinity;
        const azimuth: number = arc /
          Math.min(Math.sin(low * degrees), Math.sin(high * degrees));
        const step: number = 360 / table.length;
        if (azimuth >= 180) return Infinity;
        const first: number = Math.floor((start.azimuth - azimuth) / step);
        const last: number = Math.ceil((start.azimuth + azimuth) / step);
        let least: number = radius(first * step);
        let slope: number = 0;
        for (let i: number = first; i < last; ++i) {
          const next: number = radius((i + 1) * step);
          least = Math.min(least, next);
          slope = Math.max(slope, Math.abs(next - radius(i * step)) / step);
        }
        if (high <= least) return twistFree ? rate : rate + 2 * twistRate;
        // The radial table is linear on each ray interval. A projected
        // swing's quaternion has an azimuth term 2 sin(swing / 2).
        const around: number = azimuth / duration;
        return Math.max(rate, slope * around) +
          2 * Math.sin(high * degrees / 2) * around +
          twistRate;
      };
    }
    const side = limits?.abductionFlexed;
    const turn = limits?.twistFlexed;
    const aSlope: number = side && limits?.abduction
      ? Math.abs(side.max - limits.abduction.max) / side.flexion
      : 0;
    const tSlope: number = turn && limits?.twist
      ? Math.abs(turn.max - limits.twist.max) / turn.flexion
      : 0;
    const cone = limits?.swingDeg;
    return (f, a, t, q, at, duration, uncertainty): number => {
      // A clamped coordinate moves at most as fast as its input or either
      // moving boundary. Inside a swing cone the radial clamp is inactive.
      const sideRate: number = Math.max(a, aSlope * f);
      const twistRate: number = Math.max(t, tSlope * f);
      if (cone !== undefined && cone !== null && (f !== 0 || sideRate !== 0)) {
        const x: number = Math.abs(q[at]![0]!) + duration * f;
        const y: number = Math.abs(q[at + 1]![0]!) + duration * sideRate;
        if (x >= 180 || y >= 180 || !(cone > 0)) return Infinity;
        if (
          Math.cos(x * degrees / 2) * Math.cos(y * degrees / 2) <
          Math.cos(cone * degrees / 2)
        ) {
          // The origin-centred cone is convex (log cos is concave) and
          // contains the one-norm ball of radius cone. Its gauge therefore
          // changes by at most the input one-norm change divided by cone.
          // Radial projection divides by max(1, gauge).
          if ([limits?.flexion, limits?.abduction].some((range) =>
            range && (range.min > 0 || range.max < 0))) return Infinity;
          // The cone solver retains the feasible end of a bracket one
          // ROM tolerance wide in the two-coordinate Euclidean norm.
          uncertainty(Math.SQRT2 * AutoMovieCoreRomTolerance);
          return (1 + (x + y) / cone) * (f + sideRate) + twistRate;
        }
      }
      return f + sideRate + twistRate;
    };
  }
}

type Rate = (
  flexion: number, abduction: number, twist: number,
  coefficients: IHumanQuinticSegmentSegment["coefficients"], at: number, duration: number,
  uncertainty: (degrees: number) => void,
) => number;
