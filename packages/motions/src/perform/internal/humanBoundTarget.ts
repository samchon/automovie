import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * The live frame a limb bound to a target follows: the named person's root,
 * the named prop's root, or the target's fixed place.
 */
export function humanBoundTarget(
  target: IAutoMovieMotionTarget,
  place: IAutoMovieRigidTransform,
): IAutoMovieMotionFrameTarget {
  return "subject" in target && target.subject !== undefined
    ? { type: "root", entity: target.subject }
    : {
        type: "world",
        transform: AutoMovieEngineRigidTransform.compose(
          AutoMovieEngineRigidTransform.identity(),
          place,
        ),
      };
}
