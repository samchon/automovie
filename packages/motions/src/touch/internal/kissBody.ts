import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanLegGoal } from "../../compose/internal/humanLegGoal";
import { humanRiseFoot } from "../../compose/internal/humanRiseFoot";
import { humanRiseLift } from "../../compose/internal/humanRiseLift";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { humanTrunkPosePivot } from "../../compose/internal/humanTrunkPosePivot";

/*
 * The body of a kiss at a share of its solved angles: risen on the toes by the
 * heel raise, leaned from the hips by the pitch and the roll, and, standing,
 * lowered onto the planted legs. The one model both the kiss's solve and its
 * displayed body read, so the mouth the solve places is the mouth the figure
 * shows. The feet stay planted, so no balance is solved: the lean and the rise
 * are the kiss's key poses within their ranges.
 * Parameter body: The body.
 * Parameter stance: Both feet as they stand.
 * Parameter seated: Whether a seat bears the body: it neither rises nor is lowered
 * onto the feet.
 * Returns: For the posture the kiss is written over, the lean's pitch and roll
 * and the heel raise, degrees, with optional supported descent in metres, and
 * the ratio of each angle, 0 to 1, the posture; its neck and head are the
 * given posture's.
 */
export function prepareKissBody(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanRise.Stance,
  seated: boolean,
): (
  posture: IAutoMovieMotionHumanPosture,
  solved: Pick<IAutoMovieMotionHumanKiss.ISolved, KissBodySolved>,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    solved: Pick<IAutoMovieMotionHumanKiss.ISolved, KissBodySolved>,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const yaw: number = (posture.yaw * Math.PI) / 180;
    const cos: number = Math.cos(yaw);
    const sin: number = Math.sin(yaw);
    const raise: number = seated ? 0 : solved.raise * ratio;
    const lateral: number = (solved.shift ?? 0) * ratio;
    const forward: number = (solved.advance ?? 0) * ratio;
    const feet: IAutoMovieVector3 = humanRiseLift(body, stance, raise);
    const leaned: IAutoMovieMotionHumanPosture = humanTrunkPosePivot(
      body,
      {
        ...posture,
        yaw: posture.yaw + (solved.bearing ?? 0) * ratio,
        root: AutoMovieEngineVector3.add(posture.root, {
          x: feet.x + lateral * cos + forward * sin,
          y: feet.y,
          z: feet.z - lateral * sin + forward * cos,
        }),
      },
      { pitch: solved.pitch * ratio, roll: solved.roll * ratio },
    );
    if (seated) return leaned;

    // Standing, the root comes down as far as the planted legs ask to reach
    // their risen feet.
    function goal(side: AutoMovieHumanSide): ReturnType<typeof humanLegGoal> {
      return humanLegGoal(
        body,
        leaned,
        side,
        humanRiseFoot(body, side, stance[side], raise),
        true,
      );
    }
    const root: IAutoMovieVector3 = lowerHumanPosture(body, {
      ...leaned,
      limbs: {
        ...leaned.limbs,
        leftLeg: goal("left"),
        rightLeg: goal("right"),
      },
    }).root;
    const sink: number = (solved.sink ?? 0) * ratio;
    return {
      ...leaned,
      root: sink === 0 ? root : { ...root, y: root.y - sink },
    };
  };
}

/*
 * The alternatives of `KissBodySolved`'s site.
 */
type KissBodySolved =
  | "pitch"
  | "roll"
  | "raise"
  | "sink"
  | "shift"
  | "advance"
  | "bearing";
