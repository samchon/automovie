import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const IDENTITY: IAutoMovieRigidTransform = {
  position: ZERO,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Compute the composite rotational inertia of a link and all links carried by
 * it through the joint tree about an axis passing through the link's origin.
 *
 * Rotates the axis into each carried link's frame to project its inertia
 * tensor and applies the parallel-axis theorem from the link's origin to each
 * carried centre of mass. Returns `null` when `axis` has no length that a number
 * holds, or when any link in the carried subtree has no stated mass (`mass ===
 * null` or absent) or a mass or moment below 0.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: inertia tensor projection and the
 *   parallel-axis theorem.
 */
export function subtreeTurningInertia(
  props: AutoMoviePhysicsBeamMechanics.ISubtreeInertiaProps,
): IAutoMovieStagingResult<number | null, null> {
  const producer: string = "AutoMoviePhysicsBeamMechanics.subtreeTurningInertia";
  const findings: IFinding[] = [];
  const axisLength: number = AutoMovieGeometryMath.hypot(
    props.axis.x,
    props.axis.y,
    props.axis.z,
  );
  // The length of a long axis can overflow, and then it scales to no direction.
  const unitAxis: IAutoMovieVector3 | null = axisLength > 0 && axisLength < Infinity
    ? AutoMovieGeometryVector3.scale(props.axis, 1 / axisLength)
    : null;
  if (unitAxis === null)
    findings.push(createFinding(
      producer, "range", [props.axis.x, props.axis.y, props.axis.z],
      "a nonzero hinge axis", `The axis on "${props.link}" has no usable direction.`,
      "Give a nonzero direction in the link frame.",
    ));

  const childrenByParent: Map<
    string,
    AutoMoviePhysicsBeamMechanics.IJointEdge[]
  > = new Map();
  for (const joint of props.joints) {
    const existing: AutoMoviePhysicsBeamMechanics.IJointEdge[] | undefined =
      childrenByParent.get(joint.parent);
    if (existing !== undefined) existing.push(joint);
    else childrenByParent.set(joint.parent, [joint]);
  }

  const frames: Map<string, IAutoMovieRigidTransform> = new Map([
    [props.link, IDENTITY],
  ]);
  const queue: string[] = [props.link];
  for (let head: number = 0; head < queue.length; ++head) {
    const current: string = queue[head]!;
    const parentFrame: IAutoMovieRigidTransform = frames.get(current)!;
    const outgoing: readonly AutoMoviePhysicsBeamMechanics.IJointEdge[] | undefined =
      childrenByParent.get(current);
    if (outgoing === undefined) continue;
    const compose: (
      child: IAutoMovieRigidTransform,
    ) => IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(parentFrame);
    for (const joint of outgoing) {
      if (frames.has(joint.child)) continue;
      frames.set(joint.child, compose(joint.frame));
      queue.push(joint.child);
    }
  }

  const masses: Map<string, IAutoMovieRigMass | null> = new Map();
  for (const entry of props.links)
    if (frames.has(entry.id)) masses.set(entry.id, entry.mass);

  let sum: number = 0;
  for (const [id, frame] of frames) {
    const mass: IAutoMovieRigMass | null = masses.get(id) ?? null;
    if (mass === null) {
      findings.push(
        createFinding(
          producer,
          "missing",
          null,
          "a mass for every carried link",
          `Link "${id}" has no mass record, so the carried inertia is unknown.`,
          "State the missing mass or specify the hinge damping directly.",
        ),
      );
      continue;
    }
    if (!isValidMass(mass)) {
      findings.push(
        createFinding(
          producer,
          "range",
          null,
          "a mass of 0 or more and a positive semidefinite inertia tensor",
          `Link "${id}" has a negative mass or an invalid inertia tensor.`,
          "Check the link mass and inertia tensor.",
        ),
      );
      continue;
    }
    if (unitAxis === null) continue;
    const { x, y, z }: IAutoMovieVector3 = frame === IDENTITY
      ? unitAxis
      : AutoMovieGeometryRigidTransform.prepareLocalDirection(frame)(unitAxis);
    const { moments, products } = mass;
    const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
      unitAxis,
      frame === IDENTITY
        ? mass.centre
        : AutoMovieGeometryRigidTransform.preparePoint(frame)(mass.centre),
    );
    const term: number =
      moments.x * x * x +
      moments.y * y * y +
      moments.z * z * z +
      2 * (products.x * y * z + products.y * z * x + products.z * x * y) +
      mass.mass * AutoMovieGeometryVector3.dot(arm, arm);
    // Projecting the tensor and adding the parallel-axis term can overflow.
    if (term >= 0 && sum + term < Infinity) sum += term;
    else
      findings.push(createFinding(
        producer, "range", null, "a representable nonnegative turning inertia",
        `The contribution of link "${id}" makes the carried inertia invalid.`,
        "Check the inertia tensor, distances and mass units.",
      ));
  }
  return findings.length === 0
    ? { success: true, value: sum }
    : answerWith(null, findings);
}

function exactSumAtLeast(u: number, v: number, m: number): boolean {
  const sum: number = u + v;
  if (sum > m) return true;
  if (sum < m) return false;
  return u - (sum - v) >= 0;
}

function isExactBigIntPsd(
  a: bigint,
  b: bigint,
  c: bigint,
  d: bigint,
  e: bigint,
  f: bigint,
): boolean {
  if (a < 0n || b < 0n || c < 0n) return false;
  const mXy: bigint = a * b - f * f;
  const mYz: bigint = b * c - d * d;
  const mZx: bigint = c * a - e * e;
  if (mXy < 0n || mYz < 0n || mZx < 0n) return false;
  const det: bigint =
    a * mYz - f * (f * c - d * e) + e * (f * d - b * e);
  return det >= 0n;
}

function isExactTrianglePsd(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
): boolean {
  const parts = [
    AutoMovieGeometryMath.decomposeFiniteBinary64(a),
    AutoMovieGeometryMath.decomposeFiniteBinary64(b),
    AutoMovieGeometryMath.decomposeFiniteBinary64(c),
    AutoMovieGeometryMath.decomposeFiniteBinary64(d),
    AutoMovieGeometryMath.decomposeFiniteBinary64(e),
    AutoMovieGeometryMath.decomposeFiniteBinary64(f),
  ] as const;
  let minExp: number = Infinity;
  for (const part of parts)
    if (part.significand !== 0n && part.exponent < minExp)
      minExp = part.exponent;
  if (minExp === Infinity) return true;
  const toInt = (
    part: { readonly significand: bigint; readonly exponent: number },
  ): bigint =>
    part.significand === 0n
      ? 0n
      : part.significand << BigInt(part.exponent - minExp);
  const A: bigint = toInt(parts[0]);
  const B: bigint = toInt(parts[1]);
  const C: bigint = toInt(parts[2]);
  const D: bigint = toInt(parts[3]);
  const E: bigint = toInt(parts[4]);
  const F: bigint = toInt(parts[5]);
  // Rigid-body triangle inequality `I_1 + I_2 >= I_3` <=> `((A+B+C) E - 2 I)` PSD.
  return isExactBigIntPsd(
    B + C - A,
    C + A - B,
    A + B - C,
    -2n * D,
    -2n * E,
    -2n * F,
  );
}

function isValidMass({ mass, moments, products }: IAutoMovieRigMass): boolean {
  const { x: a, y: b, z: c } = moments;
  const { x: d, y: e, z: f } = products;
  if (mass < 0 || a < 0 || b < 0 || c < 0) return false;
  // Products of an overflowed tensor cannot enter the exact principal-minor predicates.
  if (AutoMovieGeometryMath.overflowsBinary64(Math.max(a, b, c, Math.abs(d), Math.abs(e), Math.abs(f))))
    return false;
  if (d === 0 && e === 0 && f === 0) {
    if (a >= b && a >= c) return exactSumAtLeast(Math.min(b, c), Math.max(b, c), a);
    if (b >= a && b >= c) return exactSumAtLeast(Math.min(a, c), Math.max(a, c), b);
    return exactSumAtLeast(Math.min(a, b), Math.max(a, b), c);
  }
  const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign;
  if (d !== 0 && sign([[b, c], [-d, d]]) === -1) return false;
  if (e !== 0 && sign([[c, a], [-e, e]]) === -1) return false;
  if (f !== 0 && sign([[a, b], [-f, f]]) === -1) return false;
  if (sign([
    [a, b, c], [2, d, e, f], [-a, d, d], [-b, e, e], [-c, f, f],
  ]) === -1)
    return false;
  // Fast normalized screen for `((tr I) E - 2 I)` PSD before exact dyadic BigInt fallback.
  const scale: number = Math.max(a, b, c);
  if (scale === 0) return true;
  const sa: number = a / scale;
  const sb: number = b / scale;
  const sc: number = c / scale;
  const sd: number = d / scale;
  const se: number = e / scale;
  const sf: number = f / scale;
  if (
    (a !== 0 && sa === 0) || (b !== 0 && sb === 0) || (c !== 0 && sc === 0) ||
    (d !== 0 && sd === 0) || (e !== 0 && se === 0) || (f !== 0 && sf === 0)
  )
    return isExactTrianglePsd(a, b, c, d, e, f);
  const ma: number = sb + sc - sa;
  const mb: number = sc + sa - sb;
  const mc: number = sa + sb - sc;
  const md: number = -2 * sd;
  const me: number = -2 * se;
  const mf: number = -2 * sf;
  const err: number = 16 * Number.EPSILON;
  if (ma < -err || mb < -err || mc < -err) return false;
  const mXy: number = ma * mb - mf * mf;
  const mYz: number = mb * mc - md * md;
  const mZx: number = mc * ma - me * me;
  if (mXy < -err || mYz < -err || mZx < -err) return false;
  const det: number =
    ma * mYz - mf * (mf * mc - md * me) + me * (mf * md - mb * me);
  if (det < -err) return false;
  if (ma > err && mb > err && mc > err && mXy > err && mYz > err && mZx > err && det > err)
    return true;
  return isExactTrianglePsd(a, b, c, d, e, f);
}
