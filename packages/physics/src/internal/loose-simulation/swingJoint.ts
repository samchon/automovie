import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { applyInertia } from "../free-flight/applyInertia";
import { turnInto } from "../influence/turnInto";
import type { IJointArc } from "./IJointArc";
import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseState } from "./ILooseState";
import { WAY_SHARE } from "./WAY_SHARE";
import { readHinge } from "./readHinge";
import { solveJointArcs } from "./solveJointArcs";

/**
 * Reduce one firm link on a uniformly translating support to its one coordinate.
 * The caller establishes independence before using the result.
 *
 * At an offset x from the initial orientation, the gravitational moment is
 * P cos(x) + Q sin(x). The tangent changes the stiffness by -Q. All moment
 * arms and the inertia tensor here are in the moving link's initial axes.
 */
export function swingJoint(
  one: ILooseCase,
  joint: ILooseJoint,
  from: ILooseState,
  start: number,
  end: number,
  supportSpeed: number,
  previous: IJointSwing.IError | null,
  available: number,
): IJointSwing | null {
  const { motion, freedoms, child, first, lever } = joint;
  const { mass, shape, index, reach } = one.rigids[child];
  if (
    !shape.firm || joint.parent >= 0 || joint.off || joint.breaks ||
    motion.type !== "axes" || motion.axes.length !== 1 || freedoms.length !== 1
  ) return null;
  const freedom: ILooseJoint.IFreedom = freedoms[0];
  const { turns, coordinate, rest, stiffness, damping } = freedom;
  const { least, most, by } = one.props.bodies[index].rig.coordinates[coordinate];
  if (by) return null;
  const { x, y, z } = motion.axes[0].direction;
  const axis: readonly number[] = [x, y, z];
  const { base, link, reading } = readHinge(one, joint, from.rigids, from.turns, start, "right");
  const initial: number = from.turns[first];
  const local: Float64Array = new Float64Array(15);
  shape.read(start, local);
  const arm: readonly number[] = AutoMovieGeometryVectorsOperations.cross(axis, local);
  const span: number = upperSum(reach, upperHypot3(local[0], local[1], local[2]));
  const radius: number = turns ? Math.max(lever, span) : 1;
  const allowance: number = WAY_SHARE * (turns ? Math.min(one.angle, one.distance / radius) : one.distance);
  if (!(allowance > 0 && allowance < Infinity)) return null;
  const velocity: readonly number[] = [
    ...turnInto(base, 0, link[12] - base[12], link[13] - base[13], link[14] - base[14]),
    ...turnInto(base, 0, link[15], link[16], link[17]),
  ];
  const speed: number = reading.shares[0].reduce((sum, value, i) => sum + value * velocity[i], 0);
  // A velocity jump of the support or an unresolved constraint needs an impulse.
  let residual: number = 0;
  for (const [row, way] of reading.closed.entries()) {
    const rate: number = way.reduce((sum, value, i) => sum + value * velocity[i], 0);
    residual = upperSum(residual, upperSum(
      Math.abs(reading.misses[row]), upperProduct(upperSum(end, -start), Math.abs(rate)),
    ));
  }
  // Translational closed rows measure metres, angular rows lever times
  // radians. Convert both to possible travel at the farthest carried point.
  const mismatch: number = upperSum(
    Math.abs(reading.values[0] - initial),
    upperDiv(upperProduct(residual, Math.max(1, upperDiv(span, lever))), radius),
  );
  const fit: number = lowerSum(allowance, -mismatch);
  if (!(fit > 0)) return null;
  const { gravity } = one.props;
  const weight: readonly number[] = AutoMovieGeometryVectorsOperations.scale(turnInto(link, 0, gravity.x, gravity.y, gravity.z), mass);
  const inertia: number = turns
    ? AutoMovieGeometryVectorsOperations.dot(axis, applyInertia(local.subarray(6, 12), axis)) + mass * AutoMovieGeometryVectorsOperations.dot(arm, arm)
    : mass;
  const load: number = AutoMovieGeometryVectorsOperations.dot(weight, turns ? arm : axis);
  const slope: number = turns ? AutoMovieGeometryVectorsOperations.dot(weight, AutoMovieGeometryVectorsOperations.cross(axis, arm)) : 0;
  const curved: boolean = turns && (load !== 0 || slope !== 0);
  const effective: number = stiffness - slope;
  if (!(inertia > 0 && inertia < Infinity) || (curved && !(effective > 0 && damping > 0))) return null;
  const unit: number = turns ? AutoMovieGeometryMath.radians(1) : 1;
  const force: number = load + slope * (rest - initial);
  const margin: number = upperSum(allowance, mismatch);
  const arcs: readonly IJointArc[] | null = solveJointArcs(
    curved ? { ...freedom, stiffness: effective } : freedom,
    inertia, force, initial, speed,
    upperSum(least * unit, margin), lowerSum(most * unit, -margin),
    fit, start, end, available, one.work,
  );
  if (!arcs?.length) return null;
  let offset: number = 0;
  for (const { final } of arcs)
    offset = Math.max(offset, upperSum(final, -initial), upperSum(initial, -final));
  const h: number = upperSum(end, -start);
  const extent: number = upperSum(offset, margin);
  let error: IJointSwing.IError | null = null;
  if (curved || previous) {
    if (!(effective > 0 && damping > 0)) return null;
    const low: number = AutoMovieGeometryMath.adjacentFloat64(effective / inertia, false);
    if (!(low > 0)) return null;
    const frequency: number = AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(low), false);
    const high: number = AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(upperDiv(effective, inertia)), true);
    const before: number = previous
      ? upperProduct(previous.speed, Math.max(1, upperDiv(high, previous.frequency)))
      : 0;
    // For angle error u and rate error v, R² = frequency² u² + v².
    // Damping and the monotone Coulomb graph both dissipate difference energy,
    // even if only one trajectory sticks. Hence R' <= |omitted moment| / J.
    const square: number = upperProduct(extent, extent);
    const omitted: number = upperSum(
      upperDiv(upperProduct(Math.abs(load), square), 2),
      upperDiv(upperProduct(Math.abs(slope), upperProduct(square, extent)), 6),
    );
    const rate: number = upperSum(before, upperDiv(upperProduct(h, omitted), inertia));
    // Strict inclusion rules out a first exit from the assumed angular interval.
    if (!(upperDiv(rate, frequency) < allowance && upperProduct(rate, h) < allowance)) return null;
    error = { frequency, speed: rate };
  }
  const last: IJointArc = arcs[arcs.length - 1];
  const acceleration: number =
    (force - effective * (last.final - rest) - damping * last.rate - last.friction) / inertia;
  const travel: number = upperSum(upperProduct(h, supportSpeed), upperProduct(radius, upperSum(extent, fit)));
  // A nonrepresentable endpoint cannot seed the next coupled solve.
  if (!(Math.abs(acceleration) < Infinity && travel < Infinity)) return null;
  return { joint, arcs, acceleration, travel, error };
}
