import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionBounding,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";
import * as THREE from "three";

/**
 * Tell how far what a link carries strays from an even straight way between two seconds of a
 * motion.
 *
 * The bounds of Kinematics limit the speed `v` and the acceleration `a` of every carried point
 * between the knots of the motion, from the link's own bounds and the distance to its origin.
 * Over a time `t` such a point leaves the line between its ends by at most `v t / 2`, and by at
 * most `a t² / 8` where no knot lies inside. A place that jumps at a knot adds the length of
 * the jump, read from both of its sides.
 *
 * The answer is `Infinity` where a holder of the body does not exist all the time, was left
 * unread, has lost a link or has no bound. The bounds and the knots of one body are kept for its
 * latest pair of seconds, since all of its parts are asked for the same one.
 *
 * @returns Metres, exactly 0 for what stands still.
 */
export function prepareStagedStraying(
  motion: IAutoMovieStagedMotion,
): (props: prepareStagedStraying.IProps) => number {
  const boundsOf: ReturnType<typeof AutoMovieKinematicsMotionBounding.prepare> =
    AutoMovieKinematicsMotionBounding.prepare(motion);
  const readers: Map<number, Reader> = new Map();
  const ways: Map<number, IBodyWay> = new Map();
  const corner: THREE.Vector3 = new THREE.Vector3();
  const origin: THREE.Vector3 = new THREE.Vector3();
  return ({ body: id, link: carrier, bounds, world, start, end }): number => {
    const body: number = motion.bodies.findIndex((one): boolean => one.id === id);
    if (body < 0 || !(start < end) || bounds.isEmpty()) return Infinity;
    const link: number = motion.bodies[body]!.rig.links.findIndex(
      (one): boolean => one.id === carrier,
    );
    if (link < 0) return Infinity;
    let way: IBodyWay | undefined = ways.get(body);
    if (way?.start !== start || way.end !== end)
      ways.set(body, (way = { start, end, state: read(body, start, end) }));
    const { state }: IBodyWay = way;
    const bound: IAutoMovieStagedBound | undefined = state?.bounds.get(link);
    if (state === null || bound === undefined) return Infinity;

    origin.fromArray(state.frames, 7 * link);
    let reach: number = 0;
    for (let i: number = 0; i < 8; ++i)
      reach = Math.max(
        reach,
        corner.set(
          i & 1 ? bounds.max.x : bounds.min.x,
          i & 2 ? bounds.max.y : bounds.min.y,
          i & 4 ? bounds.max.z : bounds.min.z,
        ).applyMatrix4(world).distanceTo(origin),
      );
    const turn: number = RADIAN * bound.turn;
    const speed: number = bound.speed + turn * reach;
    const acceleration: number =
      bound.acceleration + (RADIAN * bound.spin + turn * turn) * reach;
    let jumped: number = 0;
    for (const { left, right } of state.knots)
      jumped += measureJump(left, right, 7 * link, reach);
    if (speed === 0 && jumped === 0) return 0;

    const time: number = end - start;
    const even: number = (speed * time) / 2;
    const bent: number = state.isUncut
      ? Math.min(even, (acceleration * time * time) / 8)
      : even;
    const { least, most }: IAutoMovieStagedBound = bound;
    const size: number = reach + Math.max(
      Math.abs(least.x), Math.abs(least.y), Math.abs(least.z),
      Math.abs(most.x), Math.abs(most.y), Math.abs(most.z),
    );
    return bent + jumped + ROUNDING * (bent + jumped + size);
  };

  function read(body: number, start: number, end: number): IBodyState | null {
    const seconds: readonly number[] | null = listKnots(motion, body, start, end);
    if (seconds === null) return null;
    const { value } = boundsOf({
      interval: { start, end },
      bodies: Int32Array.of(body),
      links: true,
    });
    const bounds: Map<number, IAutoMovieStagedBound> = new Map();
    for (const bound of value)
      if (bound.interval.start === start && bound.interval.end === end)
        bounds.set(bound.link, bound);
    let reader: Reader | undefined = readers.get(body);
    if (reader === undefined)
      readers.set(body, (reader = AutoMovieKinematicsMotionPlaying.prepare({
        motion,
        bodies: Int32Array.of(body),
      }).value));
    const { read: readAt }: Reader = reader;
    const framesAt = (second: number, side: "left" | "right"): Float64Array | null => {
      const state: IAutoMovieStagedSampleBody = readAt({ second, side }).bodies[body]!;
      return state.type === "present" ? state.frames : null;
    };
    const frames: Float64Array | null = framesAt(start, "right");
    if (frames === null) return null;
    const knots: IKnot[] = [];
    for (const second of seconds) {
      const left: Float64Array | null = framesAt(second, "left");
      const right: Float64Array | null = framesAt(second, "right");
      if (left === null || right === null) return null;
      knots.push({ left, right });
    }
    return { bounds, frames, knots, isUncut: seconds.every((second): boolean => second === end) };
  }
}
export namespace prepareStagedStraying {
  /** A box that a link carries, over a time of the motion. */
  export interface IProps {
    /** Id of the body. */
    readonly body: string;

    /** Id of the link that carries the box rigidly. */
    readonly link: string;

    /** The box in its own axes. */
    readonly bounds: THREE.Box3;

    /** Where these axes stand in the world at `start`. */
    readonly world: THREE.Matrix4;

    /** Seconds on the clock of the motion, the start read from the right. */
    readonly start: number;
    readonly end: number;
  }
}

/** Covers the rounding of the frames, the matrices and this sum, as a share of their sizes. */
const ROUNDING: number = 4096 * Number.EPSILON;

const RADIAN: number = Math.PI / 180;

type Reader = ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"];

/** The frames of a body on both sides of a knot. */
interface IKnot {
  readonly left: Float64Array;
  readonly right: Float64Array;
}

interface IBodyState {
  /** The bound of each link, by its number. */
  readonly bounds: ReadonlyMap<number, IAutoMovieStagedBound>;

  /** The frames at the start. */
  readonly frames: Float64Array;

  /** The knots after the start, up to the end. */
  readonly knots: readonly IKnot[];

  /** Whether no knot lies before the end. */
  readonly isUncut: boolean;
}

interface IBodyWay {
  readonly start: number;
  readonly end: number;
  readonly state: IBodyState | null;
}

/** The most that a jump of a frame moves a point at a distance from its origin. */
function measureJump(
  left: Float64Array,
  right: Float64Array,
  at: number,
  reach: number,
): number {
  // Two opposite quaternions are one attitude.
  const chord = (sign: 1 | -1): number => AutoMovieGeometryMath.hypot(
    left[at + 3]! - sign * right[at + 3]!,
    left[at + 4]! - sign * right[at + 4]!,
    left[at + 5]! - sign * right[at + 5]!,
    left[at + 6]! - sign * right[at + 6]!,
  );
  return AutoMovieGeometryMath.hypot(
    left[at]! - right[at]!,
    left[at + 1]! - right[at + 1]!,
    left[at + 2]! - right[at + 2]!,
  ) + 2 * Math.min(chord(1), chord(-1)) * reach;
}

/**
 * List the seconds after `start`, up to `end`, at which something that places a body can jump, in
 * rising order: the knots of the curves of the body and of all that hold it, and the changes of
 * their holders and couplings.
 *
 * @returns `null` where one of them does not exist all the time, was left unread or lost a link.
 */
function listKnots(
  motion: IAutoMovieStagedMotion,
  body: number,
  start: number,
  end: number,
): readonly number[] | null {
  const found: Set<number> = new Set();
  const visited: Set<number> = new Set();
  function add(second: number): void {
    if (start < second && second <= end) found.add(second);
  }
  function addCurve(number: number): void {
    const { times, repeats }: IAutoMovieStagedCurve = motion.curves[number]!;
    const passes: number = repeats?.count ?? 1;
    const { curveKnotSecond } = AutoMovieGeometryCubicPieceOperations;
    const period: number = times[times.length - 1]! - times[0]!;
    const passAt = (second: number): number =>
      Math.min(passes - 1, Math.max(0, Math.floor((second - times[0]!) / period)));
    // One pass more on each side covers the rounding of the quotient.
    const last: number = Math.min(passes - 1, passAt(end) + 1);
    for (let pass: number = Math.max(0, passAt(start) - 1); pass <= last; ++pass) {
      let low: number = 0;
      let high: number = times.length;
      while (low < high) {
        const middle: number = (low + high) >>> 1;
        if (curveKnotSecond(times, middle, pass) <= start) low = middle + 1;
        else high = middle;
      }
      for (; low < times.length; ++low) {
        const second: number = curveKnotSecond(times, low, pass);
        if (second > end) break;
        add(second);
      }
    }
  }
  function visit(at: number): boolean {
    if (visited.has(at)) return true;
    visited.add(at);
    const { exists, coordinates, placements, parted, pickup, opened, ties }: IAutoMovieStagedBody =
      motion.bodies[at]!;
    if (
      !exists.some((one): boolean => one.start <= start && end <= one.end) ||
      motion.unread?.some(({ body: unread, interval }): boolean =>
        unread === at && interval.start < end && start < interval.end) ||
      parted?.some(({ interval }): boolean => interval.start <= end)
    )
      return false;
    if (pickup !== undefined) add(pickup);
    for (const { second } of [...(opened ?? []), ...(ties ?? [])]) add(second);
    for (const curve of coordinates) if (curve >= 0) addCurve(curve);
    for (const placement of placements) {
      const { interval, place, attitude } = placement;
      if (interval.end < start || end < interval.start) continue;
      add(interval.start);
      add(interval.end);
      addCurve(place);
      addCurve(attitude);
      if (placement.type === "held" && !visit(placement.body)) return false;
    }
    return true;
  }
  return visit(body) ? [...found].sort((a, b): number => a - b) : null;
}
