import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/**
 * The bone of the performer's own body a target rides (an own link, segment
 * or region, or an offset from one), or none.
 * Parameter context: The occurrence's context.
 * Parameter target: The target.
 * Returns: The bone, or none.
 */
export function humanReachTrajectoryOwn(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): AutoMovieHumanoidBone | undefined {
  if (target.type === "offset") return humanReachTrajectoryOwn(context, target.of);
  if (target.type === "surfacePatch")
    return "kind" in target.of
      ? undefined
      : humanReachTrajectoryOwn(context, target.of);
  if (
    (target.type === "link" || target.type === "segment") &&
    (target.entity ?? context.subject) === context.subject
  )
    return target.link as AutoMovieHumanoidBone;
  if (
    target.type === "site" &&
    (target.entity ?? context.subject) === context.subject
  )
    return (
      context.body.surfaces.regions as Readonly<
        Record<string, { bone: AutoMovieHumanoidBone } | undefined>
      >
    )[target.site]?.bone;
  return undefined;
}
