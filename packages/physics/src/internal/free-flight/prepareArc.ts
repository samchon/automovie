import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHalf } from "../clearance/upperHalf";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightWay } from "./IFlightWay";
import { boundArc } from "./boundArc";

/**
 * Give the movement of a body under one constant pull and one constant change of its turning.
 *
 * Its centre of mass runs a parabola, and its attitude turns evenly, faster or slower along one
 * axis. A flight, a slide, a roll, a spin and a rest are all such movements, and so is each step of a
 * body under forces that change.
 *
 * @param state The begin.
 * @param pull Metres per second squared.
 * @param twist Radians per second squared.
 * @param sway Radians per second at which the axis of its turning is itself turned. A somersault that ends
 *   turned about another axis is one even turn inside another one.
 * @param shift Metres by which the end is moved without a change of the speed at both ends.
 */
export function prepareArc({ state, start, end, pull, twist, sway = NONE, shift = NONE }: {
  readonly state: Float64Array;
  readonly start: number;
  readonly end: number;
  readonly pull: readonly [number, number, number];
  readonly twist: readonly [number, number, number];
  readonly sway?: readonly [number, number, number];
  readonly shift?: readonly [number, number, number];
}): IFlightWay {
  const first: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
    x: state[3]!,
    y: state[4]!,
    z: state[5]!,
    w: state[6]!,
  });
  const ox: number = state[0]!;
  const oy: number = state[1]!;
  const oz: number = state[2]!;
  const qx: number = first.x;
  const qy: number = first.y;
  const qz: number = first.z;
  const qw: number = first.w;
  const vx: number = state[7]!;
  const vy: number = state[8]!;
  const vz: number = state[9]!;
  const px: number = pull[0];
  const py: number = pull[1];
  const pz: number = pull[2];
  const tx: number = twist[0];
  const ty: number = twist[1];
  const tz: number = twist[2];
  const sx: number = sway[0];
  const sy: number = sway[1];
  const sz: number = sway[2];
  const fx: number = shift[0];
  const fy: number = shift[1];
  const fz: number = shift[2];
  const innerX: number = state[10]! - sx;
  const innerY: number = state[11]! - sy;
  const innerZ: number = state[12]! - sz;
  const duration: number = end - start;
  const invDuration: number = duration > 0 ? 1 / duration : 0;
  const hasSway: boolean = sx !== 0 || sy !== 0 || sz !== 0;
  const hasShift: boolean = fx !== 0 || fy !== 0 || fz !== 0;
  return {
    start,
    end,
    knots: [],
    step: Infinity,
    cubicCentre: true,
    pull: hasShift ? undefined : pull,
    extraSpeed: hasShift || hasSway
      ? (reach: number): number =>
        1.5 * invDuration * Math.sqrt(fx * fx + fy * fy + fz * fz) +
        2 * reach * Math.sqrt(sx * sx + sy * sy + sz * sz)
      : undefined,
    pace: (from, to) =>
      boundArc(
        {
          speed: [vx, vy, vz],
          pull: [px, py, pz],
          turning: [innerX, innerY, innerZ],
          twist: [tx, ty, tz],
          sway: [sx, sy, sz],
          shift: [fx, fy, fz],
          duration,
        },
        Math.max(0, lowerSum(from, -start)),
        upperSum(to, -start),
      ),
    bound: (from, to, reach, out): void => {
      const t0: number = from - start;
      const t1: number = to - start;
      for (let axis: number = 0; axis < 3; ++axis) {
        const o = axis === 0 ? ox : axis === 1 ? oy : oz;
        const v = axis === 0 ? vx : axis === 1 ? vy : vz;
        const p = axis === 0 ? px : axis === 1 ? py : pz;
        const f = axis === 0 ? fx : axis === 1 ? fy : fz;
        const p0: number = o + t0 * (v + 0.5 * t0 * p);
        const p1: number = o + t1 * (v + 0.5 * t1 * p);
        let lo: number = Math.min(p0, p1);
        let hi: number = Math.max(p0, p1);
        // With like signs both factors of the displacement are monotone in
        // magnitude. With opposite signs include the vertex of the exact
        // parabola, then enclose rounding in the read expression on both sides.
        if ((p < 0 && v > 0) || (p > 0 && v < 0)) {
          const speed = Math.abs(v);
          const acceleration = Math.abs(p);
          const vertex = speed / acceleration;
          if (vertex >= t0 && vertex <= t1) {
            const offset = upperProduct(speed, upperHalf(upperDiv(speed, acceleration)));
            if (p < 0) hi = Math.max(hi, upperSum(o, offset));
            else lo = Math.min(lo, lowerSum(o, -offset));
          }
          // A binary64 operation errs by at most epsilon times its
          // magnitude plus one subnormal tick. Halving can lose a tick
          // before multiplication by acceleration. Charge both the endpoint
          // evaluation and the interior read against the same envelope.
          const slope = upperSum(speed, upperProduct(upperHalf(t1), acceleration));
          const size = upperSum(Math.abs(o), upperProduct(t1, slope));
          const tick = upperProduct(t1, upperProduct(Number.MIN_VALUE, upperSum(acceleration, 2)));
          const error = upperProduct(2, upperSum(tick, upperSum(
            upperProduct(8 * Number.EPSILON, size), 2 * Number.MIN_VALUE,
          )));
          lo = lowerSum(lo, -error);
          hi = upperSum(hi, error);
        }
        if (hasShift && f !== 0) {
          // s is nonnegative. Up to 3/2 the exact ease has maximum
          // one at s=1. Bound both products and the rounded subtraction.
          const share = t1 * invDuration;
          const extent = share <= 1.5
            ? upperProduct(Math.abs(f), 1 + 8 * Number.EPSILON)
            : Infinity;
          if (f < 0) lo = lowerSum(lo, -extent);
          else hi = upperSum(hi, extent);
          if (!(share <= 1.5)) {
            lo = -Infinity;
            hi = Infinity;
          }
        }
        if (!(lo <= hi)) {
          lo = -Infinity;
          hi = Infinity;
        }
        out[axis] = lowerSum(lo, -reach);
        out[axis + 3] = upperSum(hi, reach);
      }
    },
    read: (second, out): void => {
      const seconds: number = second - start;
      const halfSeconds: number = seconds * 0.5;
      if (hasShift) {
        const share: number = seconds * invDuration;
        const ease: number = share * share * (3 - 2 * share);
        const pace: number = 6 * share * (1 - share) * invDuration;
        out[0] = ox + seconds * (vx + halfSeconds * px) + ease * fx;
        out[1] = oy + seconds * (vy + halfSeconds * py) + ease * fy;
        out[2] = oz + seconds * (vz + halfSeconds * pz) + ease * fz;
        out[7] = vx + seconds * px + pace * fx;
        out[8] = vy + seconds * py + pace * fy;
        out[9] = vz + seconds * pz + pace * fz;
      } else {
        out[0] = ox + seconds * (vx + halfSeconds * px);
        out[1] = oy + seconds * (vy + halfSeconds * py);
        out[2] = oz + seconds * (vz + halfSeconds * pz);
        out[7] = vx + seconds * px;
        out[8] = vy + seconds * py;
        out[9] = vz + seconds * pz;
      }
      const rx: number = innerX + seconds * tx;
      const ry: number = innerY + seconds * ty;
      const rz: number = innerZ + seconds * tz;
      const ax: number = seconds * (innerX + halfSeconds * tx);
      const ay: number = seconds * (innerY + halfSeconds * ty);
      const az: number = seconds * (innerZ + halfSeconds * tz);

      // Exponential map of inner rotation vector `a` -> `iq`, multiplied by `first` -> `mq`.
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
        out[10] = rx;
        out[11] = ry;
        out[12] = rz;
        out[3] = mx;
        out[4] = my;
        out[5] = mz;
        out[6] = mw;
        return;
      }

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

      // Rotate `r` by unit quaternion `u`: r + 2 * u_v x (u_v x r + u_w * r).
      const cx: number = uy * rz - uz * ry + uw * rx;
      const cy: number = uz * rx - ux * rz + uw * ry;
      const cz: number = ux * ry - uy * rx + uw * rz;
      out[10] = rx + 2 * (uy * cz - uz * cy) + sx;
      out[11] = ry + 2 * (uz * cx - ux * cz) + sy;
      out[12] = rz + 2 * (ux * cy - uy * cx) + sz;

      out[3] = uw * mx + ux * mw + uy * mz - uz * my;
      out[4] = uw * my - ux * mz + uy * mw + uz * mx;
      out[5] = uw * mz + ux * my - uy * mx + uz * mw;
      out[6] = uw * mw - ux * mx - uy * my - uz * mz;
    },
  };
}

/** Neither a shift nor a sway. */
const NONE: readonly [number, number, number] = [0, 0, 0];
