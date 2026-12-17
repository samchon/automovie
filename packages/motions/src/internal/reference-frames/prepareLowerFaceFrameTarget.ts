import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareEnteredFrameTarget } from "./prepareEnteredFrameTarget";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/**
 * Take the face of a link that looks most nearly down as the action is entered.
 *
 * @param stage Binds a target that this one names.
 */
export function prepareLowerFaceFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetSegment,
  stage: (target: IAutoMovieMotionFrameTarget) => EntityStage,
): EntityStage {
  const { entity, link }: IAutoMovieMotionFrameTargetSegment = target;
  const entered: EntityStage = prepareEnteredFrameTarget(
    context,
    stage({ type: "link", link, ...(entity === undefined ? {} : { entity }) }),
  );
  return (binding: IEntityBinding): IEntityReader => {
    const attitude: HumanFrameAtResult = prepareFrameTargetTransform(
      binding.scope,
      entered(binding),
    );
    let face: HumanFrameAtResult | undefined;
    return readWorldFrameTarget((film, input): ReturnType<HumanFrameAtResult> => {
      if (face === undefined) {
        const held: ReturnType<HumanFrameAtResult> = attitude(film, input);
        if (!held.success) return held;
        face = prepareFrameTargetTransform(
          binding.scope,
          stage({ ...target, face: lowest(held.value.rotation) })(binding),
        );
      }
      return face(film, input);
    });
  };
}

/** The face whose outward direction points farthest down. */
function lowest(
  rotation: Parameters<typeof AutoMovieCoreQuaternion.rotateVector>[0],
): IAutoMovieMotionFrameTargetSegment.Face {
  const rise = (axis: IAutoMovieVector3): number =>
    AutoMovieCoreQuaternion.rotateVector(rotation, axis).y;
  const front: number = rise({ x: 0, y: 0, z: 1 });
  const left: number = rise({ x: 1, y: 0, z: 0 });
  if (Math.abs(front) >= Math.abs(left)) return front <= 0 ? "front" : "back";
  return left <= 0 ? "left" : "right";
}
