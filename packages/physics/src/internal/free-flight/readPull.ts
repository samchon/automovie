import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import { PICTURE } from "./PICTURE";
import { SHORTEST } from "./SHORTEST";
import { STATE } from "./STATE";
import { solveInertia } from "./solveInertia";
import { turnBack } from "./turnBack";
import { turnInertia } from "./turnInertia";
import { withFlightScratch } from "./withFlightScratch";
import { writeRootInto } from "./writeRootInto";

/**
 * Dimensionless displacement-error threshold (`1/16 = 6.25%` of the step's
 * travel `way`) for accepting a trapezoidal external-force step. Invariant
 * under length, mass, and time unit rescaling.
 */
const STIFF: number = 1 / 16;

/**
 * Read the mean pull on a body and the mean change of its turning over one step.
 *
 * What acts is read at the begin, and at the end to which it would lead alone. The part of the change
 * that goes against the speed gained in between is a loss, as drag is. It is brought in as the
 * exponential decay that it causes, so that a leaf or a feather takes the speed of the air and never
 * swings beyond it. Of the rest the mean of both readings counts.
 *
 * @param most Longest step, seconds.
 * @param least Step below which none is shortened further, seconds. As long as `most`, that one is taken.
 * @returns The step that was taken, which is shorter only where a force is stiff in the place. What such a force
 *   still misses in the shortest step comes with it.
 * @reference Hochbruck and Ostermann, Exponential integrators, Acta Numerica 19, 2010: the decay
 *   of a stiff loss in closed form.
 */
export function readPull(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway" | "work" | "fineness">,
  state: Float64Array,
  start: number,
  most: number,
  least: number = SHORTEST * PICTURE,
): IPull {
  const { gravity, outside, work } = given;
  work?.debit("operations");
  if (!outside)
    return {
      length: most,
      pull: [gravity.x, gravity.y, gravity.z],
      twist: [0, 0, 0],
      stiffError: 0,
    };
  return withFlightScratch(work, (allocate) => predict(given, state, start, most, least, allocate));
}

/** One force predictor, including shorter trials when the first step is too stiff. */
function predict(
  { body, mass, gravity, outside, sway, fineness = 1, work }: Parameters<typeof readPull>[0],
  state: Float64Array,
  start: number,
  most: number,
  least: number,
  allocate: (length: number) => Float64Array,
): IPull {
  work?.debit("attempts");
  const force = allocate(6);
  const shape = allocate(15);
  const turn = allocate(9);
  const root = allocate(STATE);
  const moment: [number, number, number] = [0, 0, 0];
  function read(second: number, own: Float64Array, out: Float64Array | number[]): void {
    writeRootInto(body, second, own, 1, shape, turn, root);
    outside!.read(second, root, force);
    const x: number = root[0]! - own[0]!;
    const y: number = root[1]! - own[1]!;
    const z: number = root[2]! - own[2]!;
    const fx: number = force[0]!;
    const fy: number = force[1]!;
    const fz: number = force[2]!;
    const mx: number = force[3]!;
    const my: number = force[4]!;
    const mz: number = force[5]!;
    out[0] = gravity.x + fx / mass;
    out[1] = gravity.y + fy / mass;
    out[2] = gravity.z + fz / mass;
    moment[0] = mx + y * fz - z * fy;
    moment[1] = my + z * fx - x * fz;
    moment[2] = mz + x * fy - y * fx;
    const spin: [number, number, number] = solveInertia(turnInertia(shape, 6, turn), moment);
    out[3] = spin[0];
    out[4] = spin[1];
    out[5] = spin[2];
  }

  const firstReading: number[] = [0, 0, 0, 0, 0, 0];
  const endReading: number[] = [0, 0, 0, 0, 0, 0];
  read(start, state, firstReading);
  const p0: number = firstReading[0]!;
  const p1: number = firstReading[1]!;
  const p2: number = firstReading[2]!;
  const t0: number = firstReading[3]!;
  const t1: number = firstReading[4]!;
  const t2: number = firstReading[5]!;
  // A finer flight also shortens the steps that the stiffness limits. On a steady way the residual grows with their square.
  const admitted: number = STIFF * fineness * fineness;
  const next = allocate(STATE);
  const firstQuat: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
    x: state[3]!,
    y: state[4]!,
    z: state[5]!,
    w: state[6]!,
  });
  const sx: number = sway ? sway[0] : 0;
  const sy: number = sway ? sway[1] : 0;
  const sz: number = sway ? sway[2] : 0;
  const hasSway: boolean = sx !== 0 || sy !== 0 || sz !== 0;
  const ox: number = state[0]!;
  const oy: number = state[1]!;
  const oz: number = state[2]!;
  const qx: number = firstQuat.x;
  const qy: number = firstQuat.y;
  const qz: number = firstQuat.z;
  const qw: number = firstQuat.w;
  const vx: number = state[7]!;
  const vy: number = state[8]!;
  const vz: number = state[9]!;
  const innerX: number = state[10]! - sx;
  const innerY: number = state[11]! - sy;
  const innerZ: number = state[12]! - sz;

  for (let length: number = most;;) {
    const end: number = start + length;
    const seconds: number = end - start;
    const halfSeconds: number = seconds * 0.5;
    next[0] = ox + seconds * (vx + halfSeconds * p0);
    next[1] = oy + seconds * (vy + halfSeconds * p1);
    next[2] = oz + seconds * (vz + halfSeconds * p2);
    next[7] = vx + seconds * p0;
    next[8] = vy + seconds * p1;
    next[9] = vz + seconds * p2;
    const rx: number = innerX + seconds * t0;
    const ry: number = innerY + seconds * t1;
    const rz: number = innerZ + seconds * t2;
    const ax: number = seconds * (innerX + halfSeconds * t0);
    const ay: number = seconds * (innerY + halfSeconds * t1);
    const az: number = seconds * (innerZ + halfSeconds * t2);
    let mx: number;
    let my: number;
    let mz: number;
    let mw: number;
    if (ax === 0 && ay === 0 && az === 0) {
      mx = qx;
      my = qy;
      mz = qz;
      mw = qw;
    } else {
      const angle: number = Math.sqrt(ax * ax + ay * ay + az * az);
      const half: number = angle * 0.5;
      const factor: number = angle > 0 ? AutoMovieGeometryMath.sin(half) / angle : 0.5;
      const ix: number = factor * ax;
      const iy: number = factor * ay;
      const iz: number = factor * az;
      const iw: number = AutoMovieGeometryMath.cos(half);
      mx = iw * qx + ix * qw + iy * qz - iz * qy;
      my = iw * qy - ix * qz + iy * qw + iz * qx;
      mz = iw * qz + ix * qy - iy * qx + iz * qw;
      mw = iw * qw - ix * qx - iy * qy - iz * qz;
    }
    if (!hasSway) {
      next[10] = rx;
      next[11] = ry;
      next[12] = rz;
      next[3] = mx;
      next[4] = my;
      next[5] = mz;
      next[6] = mw;
    } else {
      const wx: number = seconds * sx;
      const wy: number = seconds * sy;
      const wz: number = seconds * sz;
      const oAngle: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
      const oHalf: number = oAngle * 0.5;
      const oFactor: number = oAngle > 0 ? AutoMovieGeometryMath.sin(oHalf) / oAngle : 0.5;
      const ux: number = oFactor * wx;
      const uy: number = oFactor * wy;
      const uz: number = oFactor * wz;
      const uw: number = AutoMovieGeometryMath.cos(oHalf);
      const cx: number = uy * rz - uz * ry + uw * rx;
      const cy: number = uz * rx - ux * rz + uw * ry;
      const cz: number = ux * ry - uy * rx + uw * rz;
      next[10] = rx + 2 * (uy * cz - uz * cy) + sx;
      next[11] = ry + 2 * (uz * cx - ux * cz) + sy;
      next[12] = rz + 2 * (ux * cy - uy * cx) + sz;
      next[3] = uw * mx + ux * mw + uy * mz - uz * my;
      next[4] = uw * my - ux * mz + uy * mw + uz * mx;
      next[5] = uw * mz + ux * my - uy * mx + uz * mw;
      next[6] = uw * mw - ux * mx - uy * my - uz * mz;
    }
    // A force that jumps at the end belongs to what comes behind it.
    read(AutoMovieGeometryMath.adjacentFloat64(end, false), next, endReading);
    const mean = joinReadings(
      p0,
      p1,
      p2,
      endReading[0]!,
      endReading[1]!,
      endReading[2]!,
      length,
    );
    const dx: number = next[0]! - ox;
    const dy: number = next[1]! - oy;
    const dz: number = next[2]! - oz;
    const way: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const residual: number = length * length * mean.rest;
    // Halving a step just above the floor would go below it. Try the
    // floor itself before reporting that no admitted length settled.
    if (residual <= admitted * way || length <= least) {
      // An arc turns its change of the turning along with the sway, so what acts at the end is turned back to the begin.
      const acting: Triple = [endReading[3]!, endReading[4]!, endReading[5]!];
      const turned: Triple = sway ? turnBack(sway, length, acting) : acting;
      const meanTwist = joinReadings(t0, t1, t2, turned[0], turned[1], turned[2], length);
      return {
        length,
        pull: mean.mean,
        twist: meanTwist.mean,
        stiffError: residual <= STIFF * way ? 0 : residual,
      };
    }
    // Aim straight at the longest step that is admitted.
    const aimed: number = way > 0 && residual > 0
      ? 0.9 * length * Math.sqrt((admitted * way) / residual)
      : length / 2;
    const shortened: number = aimed > 0 && aimed < length / 2
      ? aimed
      : length / 2;
    length = Math.max(shortened, least);
    work?.debit("attempts");
    work?.debit("renewals");
  }
}

/** Join what acts at both ends of a step. */
function joinReadings(
  f0: number,
  f1: number,
  f2: number,
  l0: number,
  l1: number,
  l2: number,
  length: number,
): { readonly mean: Triple; readonly rest: number } {
  const g0: number = length * f0;
  const g1: number = length * f1;
  const g2: number = length * f2;
  const square: number = g0 * g0 + g1 * g1 + g2 * g2;
  const along: number = (l0 - f0) * g0 + (l1 - f1) * g1 + (l2 - f2) * g2;
  const loss: number = square === 0 ? 0 : Math.max(0, -along / square);
  const decay: number = loss * length;
  const share: number = decay < SMALL
    ? 1 - decay / 2
    : (1 - AutoMovieGeometryMath.exp(-decay)) / decay;
  const r0: number = l0 - f0 + loss * g0;
  const r1: number = l1 - f1 + loss * g1;
  const r2: number = l2 - f2 + loss * g2;
  return {
    mean: [
      share * f0 + r0 / 2,
      share * f1 + r1 / 2,
      share * f2 + r2 / 2,
    ],
    rest: Math.sqrt(r0 * r0 + r1 * r1 + r2 * r2),
  };
}

/** Decay below which the first two terms of its series are right to the rounding. */
const SMALL: number = 1 / 67_108_864;

type Triple = readonly [number, number, number];

/** What moves a body over one step. */
interface IPull {
  /** Seconds of the step. */
  readonly length: number;

  /** Metres per second squared. */
  readonly pull: Triple;

  /** Radians per second squared. */
  readonly twist: Triple;

  /** Unmet stiffness displacement error in metres when the step floor was hit, else 0. */
  readonly stiffError: number;
}
