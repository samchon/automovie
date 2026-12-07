import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

/**
 * The collider segments a request selects, in the body's profile order.
 */
export function prepareMeasuredPartSelectHumanClearanceSubject(
  body: IAutoMovieMotionHumanActionContext["body"],
  bones: readonly AutoMovieHumanoidBone[],
): readonly IAutoMovieMotionHumanColliders.ISegment[] {
  return body.colliders.segments.filter(
    (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
      bones.some(
        (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
      ),
  );
}
