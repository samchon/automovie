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
 * Each named face's own frame is read on the entered posture, and the one whose
 * outward +Y points farthest down is taken, ties in the order front, back, left,
 * right: the lower-face read of `AutoMovieMotionHumanFrame.prepareUnder` at
 * aae68a6b2c (`prepareHumanReferenceUnderFace`), which read each face's normal
 * rather than the link's own axes.
 *
 * @param stage Binds a target that this one names.
 */
export function prepareLowerFaceFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetSegment,
  stage: (target: IAutoMovieMotionFrameTarget) => EntityStage,
): EntityStage {
  const entered: readonly (readonly [
    IAutoMovieMotionFrameTargetSegment.Face,
    EntityStage,
  ])[] = FACES.map((face) => [
    face,
    prepareEnteredFrameTarget(context, stage({ ...target, face })),
  ]);
  return (binding: IEntityBinding): IEntityReader => {
    let face: HumanFrameAtResult | undefined;
    return readWorldFrameTarget((film, input): ReturnType<HumanFrameAtResult> => {
      if (face === undefined) {
        let lowest: IAutoMovieMotionFrameTargetSegment.Face = FACES[0];
        let least: number = Infinity;
        for (const [named, at] of entered) {
          const held: ReturnType<HumanFrameAtResult> = prepareFrameTargetTransform(
            binding.scope,
            at(binding),
          )(film, input);
          if (!held.success) return held;
          const rise: number = AutoMovieCoreQuaternion.rotateVector(
            held.value.rotation,
            UP,
          ).y;
          if (rise < least) {
            least = rise;
            lowest = named;
          }
        }
        face = prepareFrameTargetTransform(
          binding.scope,
          stage({ ...target, face: lowest })(binding),
        );
      }
      return face(film, input);
    });
  };
}

/** The faces a link names, in the order a tie keeps. */
const FACES = ["front", "back", "left", "right"] as const;

/** A face frame's outward direction. */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
