import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedWhipStroke } from "./IHumanMountedWhipStroke";
import { prepareHumanMountedWhipWeight } from "./prepareHumanMountedWhipWeight";
import { prepareHumanMountedWhipTarget } from "./prepareHumanMountedWhipTarget";

/**
 * Move each striking arm toward its stroke's target by the stroke's weight,
 * leaving its rein for the stroke and returning to it; an arm with no goal is
 * left alone.
 * Parameter body: The body.
 * Parameter strokes: The strokes.
 * Returns: A reader of the displayed posture, for the hips the target is
 * read from, the limb goals to amend, the holding arms included, and local
 * seconds, giving the limb goals amended.
 */
export function prepareHumanMountedWhipStrike(
  body: IAutoMovieMotionHumanBody,
  strokes: readonly IHumanMountedWhipStroke[],
): (
  posture: IAutoMovieMotionHumanPosture,
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  t: number,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const leftWeight: (t: number) => number = prepareHumanMountedWhipWeight(strokes, "left");
  const rightWeight: (t: number) => number = prepareHumanMountedWhipWeight(strokes, "right");
  const leftTarget: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanMountedWhipTarget(body, "left");
  const rightTarget: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanMountedWhipTarget(body, "right");
  return (
    posture: IAutoMovieMotionHumanPosture,
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    t: number,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    let out: IAutoMovieMotionHumanPosture["limbs"] = limbs;
    const left: number = leftWeight(t);
    if (left > 0 && out.leftArm !== undefined)
      out = {
        ...out,
        leftArm: {
          ...out.leftArm,
          point: AutoMovieEngineVector3.prepareLerp(
            out.leftArm.point,
            leftTarget(posture),
          )(left),
          planted: false,
        },
      };
    const right: number = rightWeight(t);
    if (right > 0 && out.rightArm !== undefined)
      out = {
        ...out,
        rightArm: {
          ...out.rightArm,
          point: AutoMovieEngineVector3.prepareLerp(
            out.rightArm.point,
            rightTarget(posture),
          )(right),
          planted: false,
        },
      };
    return out;
  };
}
