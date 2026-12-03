import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBinary64Dyadic,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";

/**
 * Read the exact world velocity of a material point on a rigid displayed pose.
 * A fixed root rotation and fixed direct joints make the angular lever term
 * zero for every point, including an off-axis region. This is the fixed-angle
 * case of Bullet d3afe761, btContinuousConvexCollision.cpp.
 *
 * The proof covers the half-open film window. A caller reads the displayed
 * closing second separately because a track may end there.
 * A caller that verifies an exact successor can allow an authored redirect
 * or zero-duration blend with no displayed offset.
 */
export function prepareHumanDisplaySpeed(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
  allowSettledTransition: boolean = false,
): IAutoMovieVector3 | undefined {
  const { motion } = segment.composed;
  if (
    !hasDirectDisplay(person, segment, window, allowSettledTransition) ||
    motion.contacts.length !== 0
  )
    return undefined;

  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  for (const track of motion.tracks) {
    if (track.type === "prop") continue;
    if (
      track.start > window.start ||
      track.end < window.end ||
      track.weight !== undefined ||
      track.mask !== undefined
    )
      return undefined;
    if (track.type === "joint" && track.angles.times.length === 1) continue;
    if (
      track.type !== "root" ||
      root !== undefined ||
      track.blend === "add" ||
      track.source !== undefined ||
      track.position.width !== 3 ||
      track.rotation.width !== 4 ||
      track.rotation.times.length !== 1
    )
      return undefined;
    root = track;
  }
  return root === undefined ? undefined : affineRate(root.position, window);
}

/** Certify world transport of the complete placed pose, with passive bearing metadata. */
export function prepareHumanBearingDisplay(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
): Translation | undefined {
  const { motion } = segment;
  const { entered } = person;
  if (
    !hasDirectDisplay(person, segment, window) ||
    motion.overlay === true ||
    motion.limits.length !== 0 ||
    motion.forces.length !== 0 ||
    window.end > segment.offset + motion.end ||
    entered === undefined ||
    entered(window.start) !== segment ||
    entered(AutoMovieEngineMath.adjacentFloat64(window.end, false)) !== segment ||
    motion.contacts.length > 1 ||
    motion.contacts.some(({ part, region, kind, load, support, start, end }): boolean =>
      kind !== "bear" || load !== 0 || support.kind !== "person" || support.type !== "region" ||
      (part !== "leftLowerArm" && part !== "rightLowerArm" &&
        (part !== "chest" || region !== "sternum" || support.region !== "upperBack")) ||
      segment.offset + start * motion.end !== window.start ||
      segment.offset + end * motion.end !== window.end,
    )
  )
    return undefined;
  return prepareHumanBearingTranslation(
    segment.composed.motion.tracks,
    window,
    0,
    segment.context.entry.pose,
  );
}

/** Read the world root cells and fixed direct joints spanning a bearing window. */
export function prepareHumanBearingTranslation(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  window: IAutoMovieMotionInterval,
  offset: number,
  pose?: IAutoMoviePose,
): Translation | undefined {
  const { start, end } = window;
  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  const joints: Set<AutoMovieHumanoidBone> = new Set();
  for (const track of tracks) {
    // The last pose writer runs independently of its track's active interval.
    if (track.type === "posture" &&
        (track.placed !== undefined || track.preparePlaced !== undefined))
      return undefined;
    if (
      track.end <= Math.max(start, track.start) ||
      track.start >= end ||
      track.type === "prop"
    )
      continue;
    if (
      track.start > start ||
      track.end < end ||
      track.weight !== undefined ||
      track.mask !== undefined ||
      track.source !== undefined
    )
      return undefined;
    if (
      track.type === "joint" &&
      track.blend === "replace" &&
      track.transition !== true &&
      track.angles.width === 3 &&
      fixed(track.angles)
    ) {
      joints.add(track.bone);
      continue;
    }
    if (
      track.type !== "root" ||
      root !== undefined ||
      track.blend === "add" ||
      track.input !== undefined ||
      track.position.width !== 3 ||
      track.rotation.width !== 4 ||
      !fixed(track.rotation)
    )
      return undefined;
    root = track;
  }
  if (root === undefined || pose?.joints.some(({ bone }): boolean => !joints.has(bone)))
    return undefined;
  return bearingCells(root.position, window, offset);
}

/** Compare two placed root translations throughout the same film window. */
export function shareHumanBearingTranslation(
  own: Translation,
  theirs: Translation | undefined,
): boolean {
  if (theirs === undefined || own.cells.length !== theirs.cells.length) return false;
  const opening: Cell["minimumJerk"] = own.cells[0].minimumJerk;
  const otherOpening: Cell["minimumJerk"] = theirs.cells[0].minimumJerk;
  if (opening === undefined && otherOpening === undefined)
    return own.cells.length === 1 && shareQuadraticTranslation(own.cells[0], theirs.cells[0]);
  if (opening === undefined || otherOpening === undefined) return false;

  const separation: readonly bigint[] = own.cells.length === 1 ? [] : AXES.map(
    (axis): bigint => dyadicUnits(opening.position[axis]) - dyadicUnits(otherOpening.position[axis]),
  );
  let moving: boolean = false;
  for (const [i, cell] of own.cells.entries()) {
    const other: Cell = theirs.cells[i]!;
    const first: Cell["minimumJerk"] = cell.minimumJerk;
    const second: Cell["minimumJerk"] = other.minimumJerk;
    if (first === undefined || second === undefined ||
        cell.origin !== other.origin || first.end !== second.end ||
        first.terms.some((term, p): boolean => !AutoMovieEngineVector3.equals(term, second.terms[p]!)))
      return false;
    // Identical moving terms prove fixed separation within the cell. A later
    // cell also needs the same constant separation at its actual opening key.
    if (i !== 0 && AXES.some((axis, a): boolean =>
      dyadicUnits(first.position[axis]) - dyadicUnits(second.position[axis]) !== separation[a],
    )) return false;
    moving ||= first.terms.some((term): boolean => !AutoMovieEngineVector3.equals(term, ZERO));
  }
  return moving;
}

/** Compare the nonconstant powers of two affine or quadratic cells. */
function shareQuadraticTranslation(own: Cell, theirs: Cell): boolean {
  if (!AXES.some((axis): boolean =>
    own.linear[axis] !== 0 || own.quadratic[axis] !== 0,
  )) return false;
  if (!AXES.every((axis): boolean => own.quadratic[axis] === theirs.quadratic[axis]))
    return false;

  // For Q(t - o)^2 + L(t - o) + C, the film-time linear term is L - 2Qo.
  // Compare its exact dyadic value so rebasing cannot round away a difference.
  const shift: bigint = own.origin === theirs.origin || AXES.every((axis): boolean => own.quadratic[axis] === 0)
    ? 0n
    : dyadicUnits(own.origin) - dyadicUnits(theirs.origin);
  return AXES.every((axis): boolean => {
    const quadratic: number = own.quadratic[axis];
    const first: number = own.linear[axis];
    const second: number = theirs.linear[axis];
    if (quadratic === 0 || shift === 0n) return first === second;
    const linear: bigint = dyadicUnits(first) - dyadicUnits(second);
    return (linear << BINARY64_GRID_POWER) === 2n * dyadicUnits(quadratic) * shift;
  });
}

/** Read every represented root cell with a nonempty overlap with the window. */
function bearingCells(
  curve: IAutoMovieMotionHumanPreparedCurve,
  { start, end }: IAutoMovieMotionInterval,
  offset: number,
): Translation | undefined {
  const { times, degree, coefficients, minimumJerk }: IAutoMovieMotionHumanPreparedCurve = curve;
  if (times.length === 1 || end <= times[0]! || times.at(-1)! <= start)
    return { cells: [{ origin: 0, linear: ZERO, quadratic: ZERO }] };
  if (start < times[0]! || times.at(-1)! < end ||
      (times.length !== 2 && minimumJerk !== true))
    return undefined;
  const stride: number = degree + 1;
  const cells: Cell[] = [];
  const firstIndex: number = prepareFindPreparedSegment(curve)(start);
  for (let i: number = firstIndex; i + 1 < times.length && times[i]! < end; ++i) {
    const cellOffset: number = i * 3 * stride;
    const values: readonly number[] = coefficients.slice(cellOffset, cellOffset + 3 * stride);
    const origin: number = offset + times[i]!;
    if (!Number.isFinite(origin) || values.some((value): boolean => !Number.isFinite(value)))
      return undefined;
    function term(power: number): IAutoMovieVector3 {
      return degree < power ? ZERO : {
        x: values[power]!,
        y: values[stride + power]!,
        z: values[2 * stride + power]!,
      };
    }
    const linear: IAutoMovieVector3 = term(1);
    const quadratic: IAutoMovieVector3 = term(2);
    if (minimumJerk === true && degree === 5 &&
        AutoMovieEngineVector3.equals(linear, ZERO) && AutoMovieEngineVector3.equals(quadratic, ZERO)) {
      const stop: number = offset + times[i + 1]!;
      if (!Number.isFinite(stop) || stop <= origin) return undefined;
      cells.push({
        origin,
        linear,
        quadratic,
        minimumJerk: { end: stop, position: term(0), terms: [term(3), term(4), term(5)] },
      });
    } else {
      if (times.length !== 2 || values.some((value, index): boolean => index % stride > 2 && value !== 0))
        return undefined;
      cells.push({ origin, linear, quadratic });
    }
  }
  const [first, ...following] = cells;
  return first === undefined ? undefined : { cells: [first, ...following] };
}

/** Express one finite binary64 coefficient in units of its smallest subnormal. */
function dyadicUnits(value: number): bigint {
  if (value === 0) return 0n;
  const { significand, exponent }: IAutoMovieBinary64Dyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(value);
  return significand << (BINARY64_GRID_POWER + BigInt(exponent));
}

function hasDirectDisplay(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
  allowSettledTransition: boolean = false,
): boolean {
  const { motion } = segment.composed;
  const { transition } = segment;
  return (
    person.ready === undefined &&
    person.layers.length === 0 &&
    person.overlays.length === 0 &&
    person.holds.length === 0 &&
    (transition === undefined ||
      (allowSettledTransition && transition.offset === undefined &&
        (transition.kind === "redirect" || transition.duration === 0))) &&
    segment.stops.length === 0 &&
    segment.anchors === undefined &&
    motion.limits.length === 0 &&
    motion.inputs.length === 0 &&
    segment.motion.physical !== true &&
    window.start >= segment.entryTime &&
    window.end <= segment.end
  );
}

/** Fixed terms and equal values at every key hold a vector or root attitude. */
function fixed({
  times, width, degree, coefficients, origins,
}: IAutoMovieMotionHumanPreparedCurve): boolean {
  if (times.length === 1) return true;
  const stride: number = degree + 1;
  const cellWidth: number = (width === 4 ? 3 : width) * stride;
  return (
    coefficients.every((value, index): boolean =>
      value === (index % stride === 0 ? coefficients[index % cellWidth] : 0),
    ) &&
    (width !== 4 || origins?.every((value, index): boolean => value === origins[index % 4]) === true)
  );
}

/** Reads a fixed or single affine cell's coefficients on the film clock. */
function affineRate(
  { times, degree, coefficients }: IAutoMovieMotionHumanPreparedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieVector3 | undefined {
  if (times.length === 1 || end <= times[0]! || times.at(-1)! <= start)
    return { x: 0, y: 0, z: 0 };
  if (times.length !== 2 || start < times[0]! || times[1]! < end)
    return undefined;
  const stride: number = degree + 1;
  if (
    coefficients.some(
      (coefficient, index) => index % stride > 1 && coefficient !== 0,
    )
  )
    return undefined;
  return degree === 0
    ? { x: 0, y: 0, z: 0 }
    : {
        x: coefficients[1]!,
        y: coefficients[stride + 1]!,
        z: coefficients[2 * stride + 1]!,
      };
}

type Translation = IAutoMovieMotionHumanPreparedPosture.IRigidTranslation;
type Cell = IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell;

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const BINARY64_GRID_POWER: bigint = 1074n;
