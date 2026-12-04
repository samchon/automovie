import type {
  IAutoMovieMotionHumanActionContext,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import type { IAgainst } from "./IAgainst";
import type { IMeasuredPart } from "./IMeasuredPart";
import type { IMeasuredPlacement } from "./IMeasuredPlacement";
import { prepareAgainst } from "./prepareAgainst";

/**
 * A part measured against subjects on the performer's posed bones.
 */
export function prepareMeasuredPart(
  context: IAutoMovieMotionHumanActionContext,
  part: AutoMovieHumanoidBone,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
): IMeasuredPart {
  const profile: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    selectHumanClearanceSubject(context.body, [part]);
  const others: readonly (
    | readonly IAutoMovieMotionHumanColliders.ISegment[]
    | undefined
  )[] = subjects.map(
    (
      subject: IAutoMovieMotionHumanClearance.ISubject,
    ): readonly IAutoMovieMotionHumanColliders.ISegment[] | undefined =>
      subject.type === "own"
        ? selectHumanClearanceSubject(
            context.body,
            subject.bones.filter(
              (bone: AutoMovieHumanoidBone): boolean => bone !== part,
            ),
          )
        : undefined,
  );
  return {
    part,
    profile,
    // Each of the part's segments carries its distance readers against every
    // own subject's segments.
    segments: prepareHumanColliderPlacementPlace(
      profile,
      (
        segment: IAutoMovieMotionHumanColliders.ISegment,
        place: number,
      ): IMeasuredPlacement["prepared"] => ({
        place,
        own: others.map(
          (
            against:
              | readonly IAutoMovieMotionHumanColliders.ISegment[]
              | undefined,
          ): IAgainst | undefined =>
            against === undefined
              ? undefined
              : prepareAgainst(segment.shapes, against),
        ),
      }),
    ),
    // Each of a subject's segments carries its place in the subject's
    // selection.
    own: others.map((segments) =>
      segments === undefined
        ? undefined
        : prepareHumanColliderPlacementPlace(
            segments,
            (
              _segment: IAutoMovieMotionHumanColliders.ISegment,
              place: number,
            ): number => place,
          ),
    ),
  };
}

/**
 * The collider segments a request selects, in the body's profile order.
 */
function selectHumanClearanceSubject(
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
