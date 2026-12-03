import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionBound,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieMotionLinearSpeedBound,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Bound one pelvis material point on a placed, independently yawing display.
 *
 * The unweighted world root and fixed direct joints are the only pose writers.
 * `layPreparedRoot` and `preparePosedHumanFrame` preserve pure yaw through
 * the heading angles. With hips at the rig root, FK places the site at
 * `p(t) + Ry(t) (hips.rest.translation + hips.localRotation * site.point)`.
 * Its speed is bounded by the translation rate plus the yaw rate times
 * the lever, as in FCL's interpolated motion bound.
 *
 * The certificate covers the closed film window. A caller selecting a display
 * with extra writers outside the placed person must rule those out first.
 *
 * @see {@link https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/math/motion/tbv_motion_bound_visitor-inl.h#L203-L234 | FCL's interpolated motion bound}
 */
export function prepareRotatingHumanDisplaySpeed(
  person: Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "segments" | "ready" | "layers" | "overlays" | "holds"
  >,
  segment: IAutoMovieMotionHumanSegment,
  site: Pick<IAutoMovieHumanoidSurfaces.IFrame, "bone" | "point">,
  window: IAutoMovieMotionInterval,
): IAutoMovieMotionLinearSpeedBound | undefined {
  const { motion } = segment.composed;
  const hips: IAutoMovieBone | undefined =
    person.performer.body.bones[AutoMovieEngineBoneIndex.hips];
  if (
    site.bone !== "hips" ||
    hips?.parent !== null ||
    person.segments.at(-1) !== segment ||
    person.ready !== undefined ||
    person.layers.length !== 0 ||
    person.overlays.length !== 0 ||
    person.holds.length !== 0 ||
    segment.transition !== undefined ||
    segment.stops.length !== 0 ||
    segment.anchors !== undefined ||
    segment.motion.limits.length !== 0 ||
    segment.motion.physical === true ||
    motion.inputs.length !== 0 ||
    motion.contacts.length !== 0 ||
    window.end <= window.start ||
    window.start < segment.entryTime ||
    window.end > segment.end ||
    window.end > segment.offset + segment.motion.end
  )
    return undefined;

  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  for (const track of motion.tracks) {
    if (track.type === "prop") continue;
    if (
      track.start > window.start ||
      track.end <= window.end ||
      track.weight !== undefined ||
      track.mask !== undefined
    )
      return undefined;
    if (track.type === "joint" && track.angles.times.length === 1) continue;
    if (
      track.type !== "root" ||
      root !== undefined ||
      track.blend === "add" ||
      track.input !== undefined ||
      track.source !== undefined
    )
      return undefined;
    root = track;
  }
  if (root === undefined) return undefined;

  const angular: number | undefined = yawRate(root.rotation, window);
  if (angular === undefined) return undefined;
  const linear: number | undefined = translationSpeed(root.position, window);
  if (linear === undefined) return undefined;

  // The hip position contributes only its horizontal offset. Its fixed local
  // rotation can tilt the site offset, so bound that part by its full length.
  // The sums of absolute components bound both norms and round upward.
  const rest: IAutoMovieVector3 = hips.rest.translation;
  const { x, y, z }: IAutoMovieVector3 = site.point;
  const lever: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
    Math.abs(rest.x),
    [1, 1, 1, 1],
    [Math.abs(rest.z), Math.abs(x), Math.abs(y), Math.abs(z)],
  );
  if (lever === undefined) return undefined;
  const speed: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
    linear,
    [angular],
    [lever],
  );
  return speed === undefined ? undefined : { ...window, speed };
}

/** The constant angular speed of one affine yaw vector from identity. */
function yawRate(
  curve: IAutoMovieMotionHumanPreparedCurve,
  window: IAutoMovieMotionInterval,
): number | undefined {
  const [qx, qy, qz, qw] = curve.origins ?? [];
  if (
    curve.width !== 4 ||
    !coversAffineCell(curve, window) ||
    qx !== 0 ||
    qy !== 0 ||
    qz !== 0 ||
    (qw !== 1 && qw !== -1)
  )
    return undefined;
  const [x, dx, y, dy, z, dz] = curve.coefficients;
  if (x !== 0 || dx !== 0 || y !== 0 || z !== 0 || dz !== 0) return undefined;
  const rate: number = Math.abs(dy!);
  return rate > 0 && rate * (curve.times[1]! - curve.times[0]!) <= Math.PI / 2
    ? rate
    : undefined;
}

/** The speed bound of a world translation held or affine on one cell. */
function translationSpeed(
  curve: IAutoMovieMotionHumanPreparedCurve,
  window: IAutoMovieMotionInterval,
): number | undefined {
  if (curve.width !== 3) return undefined;
  if (curve.times.length === 1 && curve.degree === 0) return 0;
  if (!coversAffineCell(curve, window)) return undefined;
  const [, x, , y, , z] = curve.coefficients;
  return AutoMovieEngineMotionBound.chainSpeed(
    Math.abs(x!),
    [1, 1],
    [Math.abs(y!), Math.abs(z!)],
  );
}

/** The requested seconds belong to one affine cell on the film clock. */
function coversAffineCell(
  { degree, times }: IAutoMovieMotionHumanPreparedCurve,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return (
    degree === 1 && times.length === 2 && times[0]! <= start && end <= times[1]!
  );
}
