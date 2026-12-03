import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the exact world velocity of a material point on a rigid displayed pose.
 * A fixed root rotation and fixed direct joints make the angular lever term
 * zero for every point, including an off-axis region. This is the fixed-angle
 * case of Bullet d3afe761, btContinuousConvexCollision.cpp.
 *
 * The proof covers the half-open film window. A caller reads the displayed
 * closing second separately because a track may end there.
 */
export function prepareHumanDisplaySpeed(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
): IAutoMovieVector3 | undefined {
  const { motion } = segment.composed;
  if (
    person.ready !== undefined ||
    person.layers.length !== 0 ||
    person.overlays.length !== 0 ||
    person.holds.length !== 0 ||
    segment.transition !== undefined ||
    segment.stops.length !== 0 ||
    segment.anchors !== undefined ||
    motion.limits.length !== 0 ||
    motion.inputs.length !== 0 ||
    motion.contacts.length !== 0 ||
    segment.motion.physical === true ||
    window.start < segment.entryTime ||
    window.end > segment.end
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
