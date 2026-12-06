import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanHandFingers } from "../hand-kinematics/prepareHumanHandFingers";

/**
 * A seated hand laid flat by a share: the flat shape with its thumb's
 * metacarpal turned by the body's flat-thumb twist
 * (`IAutoMovieMotionHumanBody.flatThumb`), so a palm laid on a thigh or an
 * armrest does not drive its thumb into it.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: For the posture to write the hand into and the ratio, 0 for the
 * posture's own fingers to 1 for the flat hand, the posture with the hand's
 * fingers written.
 */
export function prepareSeatedFlatHand(
  body: Pick<IAutoMovieMotionHumanBody, "flatThumb">,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const turn: number = body.flatThumb[side];
  const thumb: AutoMovieHumanoidBone = `${side}ThumbMetacarpal`;
  const fingers: ReturnType<typeof prepareHumanHandFingers> =
    prepareHumanHandFingers(side, "flat", 0);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    if (ratio <= 0) return posture;
    const shown: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: {
        ...posture.joints,
        ...fingers(Math.min(1, Math.max(0, ratio)), posture.joints),
      },
    };
    if (turn === 0) return shown;
    const angle: readonly [number, number, number] = shown.joints[thumb]!;
    return {
      ...shown,
      joints: {
        ...shown.joints,
        [thumb]: [angle[0], angle[1], angle[2] + turn * ratio],
      },
    };
  };
}
