import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";
import { HumanMountPushSquare } from "./HumanMountPushSquare";
import type { IHumanMountPushBend } from "./IHumanMountPushBend";
import { prepareHumanMountPushKnee } from "./prepareHumanMountPushKnee";

/**
 * A leg's ankle bend in closed form. The knee of the two-link leg from the
 * hip to the ankle lies in the plane of the pole: with the axis `u = (ankle -
 * hip) / d`, the pole's direction square to it `w`, the thigh `a` and the
 * shank `b`, `cos α = (a² + d² - b²) / (2 a d)` and the knee is `hip + a (cos
 * α u + sin α w)`. The shank's lean off the foot's normal in that plane is
 * the ankle's sagittal flexion, the verdicts' reading.
 * Parameter body: The body, whose thigh and shank lengths are read.
 * Returns: The bend and its axis for a hip joint, an ankle, a knee's pole, all
 * in world metres, and the foot's world rotation; null for a degenerate leg.
 */
export function prepareHumanMountPushBend(
  body: IAutoMovieMotionHumanBody,
): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  pole: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IHumanMountPushBend | null {
  const kneeAt: ReturnType<typeof prepareHumanMountPushKnee> = prepareHumanMountPushKnee(
    body,
  );
  return (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    pole: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IHumanMountPushBend | null => {
    const knee: IAutoMovieVector3 | null = kneeAt(hip, ankle, pole);
    if (knee === null) return null;
    const down: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(ankle, hip),
    );
    const out: IAutoMovieVector3 = HumanMountPushSquare(
      AutoMovieCoreVector3.subtract(pole, hip),
      down,
    )!;
    const hinge: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(down, out),
    );
    function flat(v: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieCoreVector3.subtract(
        v,
        AutoMovieCoreVector3.scale(
          hinge,
          AutoMovieCoreVector3.dot(hinge, v),
        ),
      );
    }
    const lean: IAutoMovieVector3 = flat(
      AutoMovieCoreVector3.subtract(knee, ankle),
    );
  // The foot's normal and its toes, in that plane: the dorsiflexion is the
  // lean from the normal toward the toes, and the turn that lessens it tips
  // the normal toward the toes, about their cross product, both read off
  // the foot itself so neither flips as the leg swings.
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      flat(AutoMovieCoreQuaternion.rotateVector(rotation, UP)),
    );
    const forward: IAutoMovieVector3 = flat(
      AutoMovieCoreQuaternion.rotateVector(rotation, FORWARD),
    );
    const toes: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        forward,
        AutoMovieCoreVector3.scale(
          normal,
          AutoMovieCoreVector3.dot(normal, forward),
        ),
      ),
    );
    return {
    dorsiflexion:
      Math.atan2(
        AutoMovieCoreVector3.dot(lean, toes),
        AutoMovieCoreVector3.dot(lean, normal),
      ) / AutoMovieCoreQuaternion.DEG2RAD,
    axis: AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(normal, toes),
    ),
  };
  };
}
