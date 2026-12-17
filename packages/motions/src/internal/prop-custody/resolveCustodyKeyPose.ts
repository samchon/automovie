import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";

/**
 * A held prop's path key as a pose in its path's frame.
 *
 * A key states the pose itself, or the place it has, stated from another frame
 * (`IAutoMovieMotionHumanCustody.IKey.pose`). A place is a position: the prop
 * keeps the attitude it is entered with there. Both are read as the action is
 * entered, as the key's documentation states, and carried into the path's
 * frame as read then: Godot 8bcb7986 (core/math/transform_3d.cpp)
 * `affine_inverse` composed with the place.
 *
 * @param context The performer, read as the action is entered.
 * @param frame The path's frame.
 * @param prop The held prop, whose entered attitude a place keeps.
 * @param pose The key's pose or place.
 * @returns The pose in the path's frame, or the finding of a frame that
 *   cannot be read.
 */
export function resolveCustodyKeyPose(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieMotionFrameTarget,
  prop: string,
  pose: IAutoMovieMotionHumanCustody.IKey<string>["pose"],
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  if (!("type" in pose)) return { success: true, value: pose };
  const place = prepareReferenceFrameAt(context, { target: pose })(0);
  if (!place.success) return place;
  const entered = prepareReferenceFrameAt(context, {
    target: { type: "root", entity: prop },
  })(0);
  if (!entered.success) return withContactWarnings(entered, place);
  const parent = prepareReferenceFrameAt(context, { target: frame })(0);
  if (!parent.success) return withContactWarnings(parent, place, entered);
  return withContactWarnings(
    {
      success: true,
      value: AutoMovieCoreRigidTransform.prepareRelative(parent.value)({
        position: place.value.position,
        rotation: entered.value.rotation,
      }),
    },
    place,
    entered,
    parent,
  );
}
