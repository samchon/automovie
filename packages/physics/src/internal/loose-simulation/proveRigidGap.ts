import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { placeMove } from "../free-flight/placeMove";
import { writeRootInto } from "../free-flight/writeRootInto";
import { FRAME_BLUR } from "../influence/FRAME_BLUR";
import type { IFrameBound } from "../influence/IFrameBound";
import { boundMove } from "../influence/boundMove";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import { layRow } from "./layRow";
import { readFrameTurn } from "./readFrameTurn";
import { readMeetGaps } from "./readMeetGaps";
import { readRigidFrame } from "./readRigidFrame";

type Move = AutoMoviePhysicsInfluencePreparing.IMove;

/** Same probe budget as a full binary tree through four subdivisions. */
const PROBES: number = 31;

/**
 * Prove a listed pair clear when the full travel from the start would reach it.
 *
 * Read the two poses at the middle of a time and bound travel to either end.
 * The centre and attitude use the accepted Hermite step. Only this solid's
 * internal movement counts, even when another link on the body swings faster.
 * A knot, an unbounded speed or insufficient work leaves the old decision open.
 *
 * From a contact, traverse in time order away from that endpoint. Until the
 * first possible separation a compressed pair may stay compressed. From then
 * on every interval must exclude a return deeper than the passage threshold.
 *
 * @param borrow Supply scratch for sequential proofs in the same pair traversal.
 */
export function proveRigidGap(
  one: ILooseCase,
  meet: ILooseMeet,
  before: Float64Array,
  after: Float64Array,
  start: number,
  end: number,
  depth: number,
  budget?: { left: number },
  order: "forward" | "backward" | "apart" = "apart",
  borrow?: (width: number) => Float64Array,
): boolean {
  const { links, solids, rigids, movers, carriers, shifts } = one;
  if (!links || end <= start) return false;
  if (budget && budget.left < 4000) return false;
  const size: number = 7 * links.links.length;
  // The two surfaces share one state, its root, mass data and rotation.
  // Only the two time ends and the cubic coefficients persist between probes.
  const moving: number = solids[meet.b]!.rigid < 0 ? 1 : 2;
  const width: number = size + 2 * STATE + 15 + 9 + 2 + 28 * moving;
  const release = borrow ? undefined : one.work?.reserve(width * Float64Array.BYTES_PER_ELEMENT);
  let separated: boolean = order === "apart";
  let remaining = PROBES;
  let poses: Float64Array;
  let state: Float64Array, root: Float64Array, mass: Float64Array, rotation: Float64Array;
  let times: Float64Array, pieces: Float64Array, rows: Float64Array;
  type Surface = (from: number, middle: number, to: number, half: number) => number;
  type NormalTravel = (
    from: number,
    to: number,
    half: number,
    nx: number,
    ny: number,
    nz: number,
  ) => number;
  let firstBound: IFrameBound | undefined;
  let common: { rate: number; blur: number } | undefined;
  let left: Surface | null;
  let right: Surface | null;
  let leftNormal: NormalTravel | null = null;
  let rightNormal: NormalTravel | null = null;
  const bothConvex: boolean =
    links.cores[meet.a]!.length === 1 &&
    links.cores[meet.a]![0] !== null &&
    links.cores[meet.b]!.length === 1 &&
    links.cores[meet.b]![0] !== null;
  try {
    const scratch = borrow ? borrow(width) : new Float64Array(width);
    poses = scratch.subarray(0, size);
    rows = scratch.subarray(size, size + 28);
    state = scratch.subarray(size, size + STATE);
    root = scratch.subarray(size + STATE, size + 2 * STATE);
    const at: number = size + 2 * STATE;
    mass = scratch.subarray(at, at + 15);
    rotation = scratch.subarray(at + 15, at + 24);
    times = scratch.subarray(at + 24, at + 26);
    times[0] = start;
    times[1] = end;
    pieces = scratch.subarray(at + 26, width);
    left = surface(meet.a, (fn) => {
      leftNormal = fn;
    });
    right = surface(meet.b, (fn) => {
      rightNormal = fn;
    });
    return !!left && !!right && clear(start, end, 0);
  } finally {
    release?.();
  }

  function clear(from: number, to: number, pending: number): boolean {
    const middle: number = from + (to - from) / 2;
    if (middle <= from || middle >= to || remaining === 0) return false;
    --remaining;
    // Same work charge as a listed rigid pair in stepLoose.
    if (budget) {
      if (budget.left < 4000) return false;
      budget.left -= 4000;
    }
    one.work?.debit("operations");
    const half: number = Math.max(upperSum(middle, -from), upperSum(to, -middle));
    const world = upperSum(left!(from, middle, to, half), right!(from, middle, to, half));
    const travel = common ? Math.min(world, upperSum(common.blur, upperProduct(half, common.rate))) : world;
    if (travel === Infinity) return false;
    const gap = readMeetGaps(one, [meet], poses)[0];
    if (!gap || gap.reading.near === Infinity) return false;
    if (!separated && travel <= -gap.reading.far) return true;
    const allowance: number = lowerSum(gap.reading.near, depth);
    if (travel <= allowance) {
      separated = true;
      return true;
    }
    // Before giving up on a leaf due to probe exhaustion, project motion onto the
    // exact separating-plane normal for convex pairs so tangential speed does not
    // mask true normal separation.
    if (
      remaining < pending + 2 &&
      bothConvex &&
      leftNormal !== null &&
      rightNormal !== null &&
      gap.reading.exact &&
      gap.reading.near >= 0
    ) {
      const { x, y, z } = gap.reading.normal;
      const nLen: number = Math.hypot(x, y, z);
      if (nLen > 0) {
        const nx: number = x / nLen;
        const ny: number = y / nLen;
        const nz: number = z / nLen;
        const projected: number = upperSum(
          leftNormal(from, to, half, nx, ny, nz),
          rightNormal(from, to, half, nx, ny, nz),
        );
        if (projected <= allowance) {
          separated = true;
          return true;
        }
      }
    }
    // Each pending sibling still needs at least one probe. Spend unused
    // probes from clear branches where the separation is least certain.
    if (remaining < pending + 2 || (separated && gap.reading.near < -depth)) return false;
    return order === "backward"
      ? clear(middle, to, pending + 1) && clear(from, middle, pending)
      : clear(from, middle, pending + 1) && clear(middle, to, pending);
  }

  // Remove a common rigid motion. In a frame centred on A and turning
  // with its initial world spin w, the relative centre velocity has
  // length |r' - w × r|, r = B - A. This world vector changes at most
  // by (|r''| + |w| |r'|) dt. Bound both residual spins independently.
  function relative(a: IFrameBound, b: IFrameBound): typeof common {
    const i = solids[meet.a].rigid, j = solids[meet.b].rigid;
    const p = i * STATE, q = j * STATE;
    const w = upperHypot3(before[p + 10], before[p + 11], before[p + 12]);
    const dt = upperSum(end, -start);
    const speed = upperSum(a.speed, b.speed);
    const extent = upperSum(a.reach, b.reach);
    const scale = upperSum(speed, upperProduct(w, extent));
    const rate = upperSum(upperSum(a.acceleration, b.acceleration), upperProduct(w, speed));
    function difference(k: number): number {
      return before[q + k] - before[p + k];
    }
    function residual(k: number): number {
      const u = (k + 1) % 3, v = (k + 2) % 3;
      return difference(7 + k) - before[p + 10 + u] * difference(v) + before[p + 10 + v] * difference(u);
    }
    // The subtractions, products and sums in each velocity component
    // round against absolute input sizes even for exact common motion.
    const centre = upperSum(upperHypot3(residual(0), residual(1), residual(2)),
      upperSum(upperProduct(dt, rate), upperProduct(4 * FRAME_BLUR, scale)));
    const spin = upperHypot3(difference(10), difference(11), difference(12));
    const angular = upperProduct(4 * FRAME_BLUR, upperSum(w, upperSum(a.turning, b.turning)));
    const leftRate = upperSum(angular, upperProduct(dt, a.twist));
    const rightRate = upperSum(spin, upperSum(angular, upperProduct(dt, b.twist)));
    const total = upperSum(centre, upperSum(upperProduct(leftRate, rigids[i].reach),
      upperProduct(rightRate, rigids[j].reach)));
    const blur = upperProduct(4 * FRAME_BLUR, upperSum(extent, upperSum(rigids[i].reach, rigids[j].reach)));
    return total < Infinity && blur < Infinity ? { rate: total, blur } : undefined;
  }

  function inside(second: number): boolean {
    return start < second && second < end;
  }

  function surface(index: number, setNormal: (fn: NormalTravel | null) => void): Surface | null {
    if (links!.faults[index] !== null) return null;
    const { balls } = links!;
    const k: number = 4 * index;
    const far: number = upperSum(upperHypot3(balls[k]!, balls[k + 1]!, balls[k + 2]!), balls[k + 3]!);
    const { rigid, shift } = solids[index]!;
    const local: Move | null = rigid < 0 ? movers[carriers[index]!]!.move : shift < 0 ? null : shifts[shift]!.move;
    if (local && listFrameSeconds(local, start, end).some(inside)) return null;
    let lastBound: IFrameBound | null = null;
    if (rigid < 0) {
      setNormal((from, to, half, nx, ny, nz) =>
        lastBound ? normalTravel(local!.place, from, to, half, lastBound, far, false, nx, ny, nz) : Infinity,
      );
      return (from, middle, to, half) => {
        const bound: IFrameBound = boundMove(local!, from, to);
        lastBound = bound;
        if (bound.turning === Infinity) return Infinity;
        placeMove(local!, middle, poses, 7 * index);
        return travel(bound, far, half);
      };
    }
    const { shape, reach } = rigids[rigid]!;
    if (shape.seconds?.some(inside) || (!shape.firm && !shape.boundCentre && !shape.stands(start, end))) return null;
    const offset: number = STATE * rigid;
    const a: Float64Array = before.subarray(offset, offset + STATE);
    const b: Float64Array = after.subarray(offset, offset + STATE);
    const dot: number = a[3]! * b[3]! + a[4]! * b[4]! + a[5]! * b[5]! + a[6]! * b[6]!;
    // These rows die when the cubic has been written. The first probe
    // can then reuse their space for the state, root and mass data.
    const first = layRow(a, 1, rows.subarray(0, 14));
    const last = layRow(b, dot < 0 ? -1 : 1, rows.subarray(14));
    const coefficients = index === meet.a ? pieces.subarray(0, 28) : pieces.subarray(28);
    for (let i: number = 0; i < 7; ++i)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * i, end - start, first[i]!, first[i + 7]!, last[i]!, last[i + 7]!);
    const move: Move = {
      place: { kind: "place", width: 3, times, coefficients: coefficients.subarray(0, 12) },
      attitude: { kind: "attitude", width: 4, times, coefficients: coefficients.subarray(12) },
    };
    if (shift < 0 && shape.firm) {
      shape.read(start, mass);
      const { solid } = solids[index]!;
      const centeredSphere: boolean =
        solid.kind === "sphere" &&
        solid.transform.position.x === 0 &&
        solid.transform.position.y === 0 &&
        solid.transform.position.z === 0 &&
        mass[0] === 0 &&
        mass[1] === 0 &&
        mass[2] === 0;
      setNormal((from, to, half, nx, ny, nz) =>
        lastBound ? normalTravel(move.place, from, to, half, lastBound, reach, centeredSphere, nx, ny, nz) : Infinity,
      );
    } else {
      setNormal(null);
    }
    return (from, middle, to, half) => {
      const bound: IFrameBound = boundMove(move, from, to);
      lastBound = bound;
      if (bound.turning === Infinity) return Infinity;
      if (from === start && to === end && shift < 0 && shape.firm) {
        if (index === meet.a) firstBound = bound;
        else if (firstBound) common = relative(firstBound, bound);
      }
      const carried = local && boundMove(local, from, to);
      if (carried?.turning === Infinity) return Infinity;
      placeMove(move, middle, state, 0);
      writeRootInto(shape, middle, state, 1, mass, rotation, root);
      if (shift < 0) poses.set(root.subarray(0, 7), 7 * index);
      else {
        const pose = readRigidFrame(one, state, rigid, middle, shift, "right", root);
        poses.set(pose.subarray(0, 3), 7 * index);
        poses.set(readFrameTurn(pose), 7 * index + 3);
      }
      const inner: number = shape.firm ? 0 : upperProduct(half, shape.boundCentre?.(from, to).speed ?? 0);
      const slip: number = carried ? travel(carried, far, half) : 0;
      return upperSum(travel(bound, reach, half), upperSum(inner, slip));
    };
  }
}

function travel(bound: IFrameBound, radius: number, half: number): number {
  const rate: number = upperSum(bound.speed, bound.turning === 0 ? 0 : upperProduct(bound.turning, radius));
  return upperSum(upperProduct(half, rate), upperProduct(4 * FRAME_BLUR, upperSum(bound.reach, radius)));
}

/**
 * Upper bound on a convex solid's support excursion along unit normal `(nx, ny, nz)` over `[from, to]`.
 */
function normalTravel(
  place: Move["place"],
  from: number,
  to: number,
  half: number,
  bound: IFrameBound,
  radius: number,
  centeredSphere: boolean,
  nx: number,
  ny: number,
  nz: number,
): number {
  if (place.repeats) return travel(bound, radius, half);
  const { times, coefficients } = place;
  if (times.length < 2 || from < times[0]! || to > times[times.length - 1]!)
    return travel(bound, radius, half);
  let low: number = 0;
  let high: number = times.length - 1;
  while (high - low > 1) {
    const mid: number = (low + high) >> 1;
    if (times[mid]! <= from) low = mid;
    else high = mid;
  }
  if (to > times[low + 1]!) return travel(bound, radius, half);
  const t0: number = times[low]!;
  const u0: number = from - t0;
  const u1: number = to - t0;
  const base: number = 12 * low;
  const d1: number =
    nx * coefficients[base + 1]! + ny * coefficients[base + 5]! + nz * coefficients[base + 9]!;
  const d2: number =
    nx * coefficients[base + 2]! + ny * coefficients[base + 6]! + nz * coefficients[base + 10]!;
  const d3: number =
    nx * coefficients[base + 3]! + ny * coefficients[base + 7]! + nz * coefficients[base + 11]!;
  const evalRate = (u: number): number => Math.abs(d1 + u * (2 * d2 + 3 * d3 * u));
  let maxRate: number = Math.max(evalRate(u0), evalRate(u1));
  if (d3 !== 0) {
    const uStar: number = -d2 / (3 * d3);
    if (uStar > u0 && uStar < u1) maxRate = Math.max(maxRate, evalRate(uStar));
  }
  const linearRate: number = upperSum(maxRate, upperProduct(8 * FRAME_BLUR, bound.speed));
  const rotRate: number = centeredSphere || bound.turning === 0 ? 0 : upperProduct(bound.turning, radius);
  const rate: number = upperSum(linearRate, rotRate);
  return upperSum(upperProduct(half, rate), upperProduct(8 * FRAME_BLUR, upperSum(bound.reach, radius)));
}
