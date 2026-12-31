import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { boundCurveMotion } from "../influence/boundCurveMotion";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightSpan } from "./IFlightSpan";
import { PROVED } from "./PROVED";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { TRIES } from "./TRIES";
import { afterKnot } from "./afterKnot";
import { boundRoot } from "./boundRoot";
import { upperTotal } from "./upperTotal";
import { writeRoot } from "./writeRoot";

/**
 * Check the first arrival of a given launch at a moving place. Before the earliest admitted
 * second the relative chord must stay outside the tolerance ball even after drift and the
 * greatest departure from the chord, A h²/8. At the chosen second the whole error fits inside.
 * A miss instead compares both sides with the witness distance plus the admitted drift.
 */
export function boundPass(
  { way, from, to, apart }: IFlightSpan,
  body: IFlightBody,
  target: IAutoMovieStagedCurve,
  second: number,
  tolerance: number,
  near: number,
  missed?: number,
): boolean {
  if (from >= second && missed === undefined) return true;
  if (!way.pace || tolerance <= 0) return false;
  const knots = body.seconds;
  if (knots && (knots[afterKnot(knots, from)] ?? Infinity) < to) return false;
  const radius = missed === undefined ? near : upperSum(missed, upperProduct(PROVED, near));
  const state = new Float64Array(STATE);
  const place = new Float64Array(3);
  const offset = (at: number, side: "left" | "right") => {
    way.read(at, state, side);
    const root = writeRoot(body, at, state, 1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(target, at, side, place);
    const x = root[0]! - place[0]!, y = root[1]! - place[1]!, z = root[2]! - place[2]!;
    return { x, y, z, length: upperHypot3(x, y, z), scale: upperHypot3(root[0]!, root[1]!, root[2]!) };
  };
  if (from <= second && to >= second) {
    const at = offset(second, "left");
    // The witness belongs to the left piece, even when the next one jumps at this second.
    const left = AutoMovieGeometryMath.adjacentFloat64(second, false);
    const blur = upperProduct(4 * SPARE, upperSum(at.scale, boundCurveMotion(target, left, second).reach));
    if (upperTotal(at.length, apart.place, blur) > radius) return false;
  }
  const pace = boundRoot(body, way.pace(from, to), from, to);
  const early = upperSum(second, -tolerance);
  const late = lowerSum(second, tolerance);
  let start = from;
  for (const knot of [...listFrameSeconds(target, from, to), to]) {
    if (start >= early && missed === undefined) break;
    if (start < early && !clear(start, Math.min(knot, early))) return false;
    if (missed !== undefined && knot > late && !clear(Math.max(start, late), knot)) return false;
    start = knot;
  }
  return true;

  function clear(
    start: number,
    end: number,
    depth: number = 0,
    first?: ReturnType<typeof offset>,
    last?: ReturnType<typeof offset>,
  ): boolean {
    if (end <= start) return true;
    const a = first ?? offset(start, "right"), b = last ?? offset(end, "left");
    const motion = boundCurveMotion(target, start, end);
    const h = upperSum(end, -start);
    const bend = upperProduct(upperSum(pace.acceleration, motion.acceleration), upperProduct(h, h)) / 8;
    const blur = upperProduct(4 * SPARE, upperTotal(a.scale, b.scale, motion.reach));
    const room = upperTotal(radius, apart.place, bend, blur);
    // A centred parabola can bend away from a linear target over a
    // whole coordinate. Its signed separation then has no interior
    // minimum, even when the absolute chord error is large.
    if (bend > 0 && way.pull && body.firm && motion.acceleration === 0) {
      const shape = new Float64Array(15);
      body.read(start, shape);
      if (shape[0] === 0 && shape[1] === 0 && shape[2] === 0) {
        const needed = upperTotal(radius, apart.place, blur);
        for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
          const sign = a[key] > 0 ? 1 : -1;
          if (sign * way.pull[axis]! <= 0 && Math.min(sign * a[key], sign * b[key]) > needed) return true;
        }
      }
    }
    if (separates(a, b, room)) return true;
    // Subdivision reduces the bend but cannot move a doubtful endpoint.
    const mid = start + (end - start) / 2;
    if (!(bend > 0 && depth < TRIES && mid > start && mid < end &&
      Math.min(a.length, b.length) > upperSum(radius, apart.place))) return false;
    // The interval has no interior knot. Both children use the same midpoint.
    const middle = offset(mid, "right");
    return clear(start, mid, depth + 1, a, middle) && clear(mid, end, depth + 1, middle, b);
  }

  function separates(a: ReturnType<typeof offset>, b: ReturnType<typeof offset>, room: number): boolean {
    // The squared length on the chord has Bernstein coefficients |a|², a·b and |b|².
    const dot = lowerSum(a.x * b.x + a.y * b.y + a.z * b.z, -upperProduct(SPARE, upperProduct(a.length, b.length)));
    if (Math.min(a.length * (1 - SPARE), b.length * (1 - SPARE)) <= room) return false;
    if (dot > upperProduct(room, room)) return true;
    // An obtuse chord can still miss by a wide margin. Its nearest point suggests
    // a separating direction. Certify the projection of both ends independently,
    // so the calculation of that direction needs no accuracy assumption.
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const square = dx * dx + dy * dy + dz * dz;
    if (square === 0) return false;
    const u = -(a.x * dx + a.y * dy + a.z * dz) / square;
    const x = a.x + u * dx, y = a.y + u * dy, z = a.z + u * dz;
    const size = upperHypot3(x, y, z);
    const projection = (p: typeof a): number => lowerSum(
      x * p.x + y * p.y + z * p.z, -upperProduct(SPARE, upperProduct(size, p.length)),
    );
    return Math.min(projection(a), projection(b)) > upperProduct(room, size);
  }
}
