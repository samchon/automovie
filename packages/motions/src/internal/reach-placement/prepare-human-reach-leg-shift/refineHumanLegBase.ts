import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";

/**
 * Restore a projected supporting ankle on the moving hip's reach sphere.
 * Two tangent directions and three pelvis angles leave the reach invariant.
 * Each of at most two damped steps needs five extra local FK reads and one
 * candidate. A worsening step permits one midpoint probe before refusal.
 * The caller owns the complete displayed-pose check.
 */
export function refineHumanLegBase(
  base: IAutoMovieMotionHumanPosture,
  hip: IAutoMovieVector3,
  mark: IAutoMovieVector3,
  support: IAutoMovieResolvedBone,
  first: IAutoMovieResolvedBone,
  read: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone,
  excess: number = 0,
): IAutoMovieMotionHumanPosture | undefined {
  const linear: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const angular: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;
  const scale: number = linear / Math.sin(angular * Math.PI / 360);
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    support.worldRotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(humanPostureHeading(base)),
    AutoMovieCoreVector3.subtract(hip, base.root),
  );
  const radial: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(hip, mark);
  const radius: number = AutoMovieCoreVector3.length(radial);
  if (radial.x === 0 && radial.z === 0) return undefined;
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({
    x: -radial.z,
    y: 0,
    z: radial.x,
  });
  const rise: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.cross(radial, across),
  );
  const unit: number = radius * Math.PI / 180;
  function pose(values: readonly number[]): IAutoMovieMotionHumanPosture {
    const changed: IAutoMovieMotionHumanPosture = {
      ...base,
      yaw: base.yaw + values[0]!,
      pitch: base.pitch + values[1]!,
      roll: base.roll + values[2]!,
    };
    const ray: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      AutoMovieCoreVector3.addScaled(radial, across, values[3]! * unit),
      rise,
      values[4]! * unit,
    );
    changed.root = AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.addScaled(mark, AutoMovieCoreVector3.normalize(ray), radius),
      AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(changed), offset),
    );
    return changed;
  }
  function residual(foot: IAutoMovieResolvedBone): number[] {
    const p: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      foot.worldPosition,
      support.worldPosition,
    );
    const q: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      foot.worldRotation,
      inverse,
    );
    const factor: number = q.w < 0 ? -scale : scale;
    return [p.x, p.y, p.z, factor * q.x, factor * q.y, factor * q.z];
  }
  function dot(a: readonly number[], b: readonly number[]): number {
    let sum: number = 0;
    for (let i: number = 0; i < a.length; ++i) sum += a[i]! * b[i]!;
    return sum;
  }
  // Probe one tenth of angular resolution. Ten squared degrees of
  // correction cost one squared spatial resolution in the normal equations.
  const step: number = angular / 10;
  const damping: number = linear * linear / 10;
  function admitted(result: readonly number[]): boolean {
    return Math.hypot(result[0]!, result[1]!, result[2]!) <= linear &&
      Math.hypot(result[3]!, result[4]!, result[5]!) <= linear;
  }
  const values: number[] = [0, -excess, 0, 0, 0];
  const initialPose: IAutoMovieMotionHumanPosture = excess === 0
    ? base
    : pose(values);
  let error: number[] = residual(excess === 0 ? first : read(initialPose));
  if (admitted(error)) return initialPose;
  for (let pass: number = 0; pass < 2; ++pass) {
    const columns: number[][] = [];
    for (let axis: number = 0; axis < values.length; ++axis) {
      const initial: number = values[axis]!;
      values[axis] = initial + step;
      const probe: number[] = residual(read(pose(values)));
      values[axis] = initial;
      for (let i: number = 0; i < probe.length; ++i)
        probe[i] = (probe[i]! - error[i]!) / step;
      columns.push(probe);
    }
    const correction: number[] | null = AutoMovieCoreMath.solveLinearSystem(
      columns.map((a: number[], i: number): number[] =>
        columns.map(
          (b: number[], j: number): number => dot(a, b) + (i === j ? damping : 0),
        ),
      ),
      columns.map((a: number[]): number => -dot(a, error)),
    );
    if (correction === null) return undefined;
    for (let i: number = 0; i < values.length; ++i)
      values[i] = values[i]! + correction[i]!;
    const next: IAutoMovieMotionHumanPosture = pose(values);
    const result: number[] = residual(read(next));
    if (admitted(result)) return next;
    const change: number = dot(result, result) - dot(error, error);
    if (change === 0) return undefined;
    if (change > 0) {
      // The active joint limit can change across a full tangent step.
      // Reuse its direction without building another Jacobian.
      for (let i: number = 0; i < values.length; ++i)
        values[i] = values[i]! - correction[i]! / 2;
      const midpoint: IAutoMovieMotionHumanPosture = pose(values);
      return admitted(residual(read(midpoint))) ? midpoint : undefined;
    }
    error = result;
  }
  return undefined;
}
