import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { measureApart } from "./measureApart";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { pushBody } from "./pushBody";
import { readPull } from "./readPull";

/** Empty push list reused when no instantaneous impulse falls at a step boundary. */
const EMPTY_PUSHES: readonly AutoMoviePhysicsInfluencePreparing.IPush[] = [];

/**
 * Estimate how far the steps of a free flight carry it off its true way.
 *
 * The same time is followed again with each two steps taken as one. A step misses by the cube of its length, so
 * one over both misses by eight parts where the two miss by two, and the flights differ by three times the error of the
 * finer one. A step without an equal neighbour is halved instead. That takes three quarters off its error, so four
 * times the difference makes it as wrong.
 *
 * It is an estimate and no bound: where a force has a kink within a step, the error falls more slowly than by the
 * cube.
 *
 * @param state About the centre of mass at the begin.
 * @param ways The movements that followed from there, without a touch.
 * @returns The greatest error of the root at their ends, as a multiple of `distance` or `angle`.
 * @reference Hairer, Norsett and Wanner, Solving Ordinary Differential Equations I, section II.4: the
 *   error from two step lengths.
 */
export function measureDrift(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway" | "distance" | "angle" | "work">,
  state: Float64Array,
  ways: readonly IFlightWay[],
): number {
  const { sway } = given;
  const events = prepareFlightEvents(given.outside);
  const sx: number = sway ? sway[0] : 0;
  const sy: number = sway ? sway[1] : 0;
  const sz: number = sway ? sway[2] : 0;
  const hasSway: boolean = sx !== 0 || sy !== 0 || sz !== 0;

  /** Take one step over all of a time, however stiff the force is, into `out`. */
  const stepInto = (
    own: Float64Array,
    start: number,
    end: number,
    out: Float64Array,
  ): void => {
    const seconds: number = end - start;
    const { pull, twist } = readPull(given, own, start, seconds, seconds);
    const halfSeconds: number = seconds * 0.5;
    const ox: number = own[0]!;
    const oy: number = own[1]!;
    const oz: number = own[2]!;
    const vx: number = own[7]!;
    const vy: number = own[8]!;
    const vz: number = own[9]!;
    const px: number = pull[0];
    const py: number = pull[1];
    const pz: number = pull[2];
    const tx: number = twist[0];
    const ty: number = twist[1];
    const tz: number = twist[2];
    out[0] = ox + seconds * (vx + halfSeconds * px);
    out[1] = oy + seconds * (vy + halfSeconds * py);
    out[2] = oz + seconds * (vz + halfSeconds * pz);
    out[7] = vx + seconds * px;
    out[8] = vy + seconds * py;
    out[9] = vz + seconds * pz;

    const first: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
      x: own[3]!,
      y: own[4]!,
      z: own[5]!,
      w: own[6]!,
    });
    const qx: number = first.x;
    const qy: number = first.y;
    const qz: number = first.z;
    const qw: number = first.w;
    const innerX: number = own[10]! - sx;
    const innerY: number = own[11]! - sy;
    const innerZ: number = own[12]! - sz;
    const rx: number = innerX + seconds * tx;
    const ry: number = innerY + seconds * ty;
    const rz: number = innerZ + seconds * tz;
    const ax: number = seconds * (innerX + halfSeconds * tx);
    const ay: number = seconds * (innerY + halfSeconds * ty);
    const az: number = seconds * (innerZ + halfSeconds * tz);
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
  };

  const fine: Float64Array = new Float64Array(STATE);
  const bufA: Float64Array = new Float64Array(STATE);
  const bufB: Float64Array = new Float64Array(STATE);
  const midBuf: Float64Array = new Float64Array(STATE);
  const halfBuf: Float64Array = new Float64Array(STATE);
  let own: Float64Array = state;
  let most: number = 0;
  for (let at: number = 0; at < ways.length;) {
    const way: IFlightWay = ways[at]!;
    const next: IFlightWay | undefined = ways[at + 1];
    const isPair: boolean = next !== undefined &&
      isEven(way.end - way.start, next.end - next.start) &&
      // A force that jumps between both belongs to neither of them alone.
      events?.until(way.start, next.end) === next.end;
    const last: IFlightWay = isPair ? next! : way;
    const { end } = last;
    const coarse: Float64Array = own === bufA ? bufB : bufA;
    stepInto(own, way.start, end, coarse);
    if (!isPair) {
      const middle: number = way.start + (end - way.start) / 2;
      stepInto(own, way.start, middle, midBuf);
      stepInto(midBuf, middle, end, halfBuf);
      for (let axis: number = 0; axis < STATE; ++axis)
        coarse[axis] = coarse[axis]! + 4 * (coarse[axis]! - halfBuf[axis]!);
      const { x, y, z, w } = AutoMovieGeometryQuaternion.normalize({
        x: coarse[3]!,
        y: coarse[4]!,
        z: coarse[5]!,
        w: coarse[6]!,
      });
      coarse[3] = x;
      coarse[4] = y;
      coarse[5] = z;
      coarse[6] = w;
    }
    last.read(end, fine);
    most = Math.max(most, measureApart(given, end, fine, coarse) / 3);
    at += isPair ? 2 : 1;
    const pushes: readonly AutoMoviePhysicsInfluencePreparing.IPush[] = at < ways.length && events
      ? events.pushes(end)
      : EMPTY_PUSHES;
    own = pushes.length === 0 ? coarse : pushBody(given, coarse, end, pushes);
  }
  return most;
}

/**
 * Whether two steps are of nearly one length. With three quarters as their least ratio, the difference shows
 * at least 9 tenths of three times their error: `3 r (1 + r) / (1 + r³) = 2.77`.
 */
function isEven(first: number, second: number): boolean {
  return 4 * Math.min(first, second) >= 3 * Math.max(first, second);
}
