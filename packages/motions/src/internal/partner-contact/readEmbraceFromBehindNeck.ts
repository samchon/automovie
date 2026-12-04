import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanJoints } from "@automovie/interface";
import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import type { IEmbraceFromBehindSolution } from "./IEmbraceFromBehindSolution";
import type { EmbraceFromBehindNeckBone } from "./EmbraceFromBehindNeckBone";

const flexNeck = prepareHumanHeadShare(0);

const tiltNeck = prepareHumanHeadShare(1);

const turnNeck = prepareHumanHeadShare(2);

/**
 * The neck's flexion, side bend and turn at a share, added over the posture's
 * own.
 */
export function readEmbraceFromBehindNeck(
  posture: IAutoMovieMotionHumanPosture,
  s: IEmbraceFromBehindSolution,
  k: number,
): IAutoMovieMotionHumanPosture {
  const flexion: IAutoMovieMotionHumanJoints.Angles =
    flexNeck(s.flexion * k);
  const bend: IAutoMovieMotionHumanJoints.Angles =
    tiltNeck(s.tilt * k);
  const turn: IAutoMovieMotionHumanJoints.Angles =
    turnNeck(s.twist * k);
  function added(bone: EmbraceFromBehindNeckBone): readonly [number, number, number] {
    const held: readonly [number, number, number] = posture.joints[bone] ?? [
      0, 0, 0,
    ];
    // Protraction flexes the neck bone and extends the head bone as much.
    const jut: number = (bone === "neck" ? 1 : -1) * s.protract * k;
    return [
      held[0] + flexion[bone]![0] + jut,
      held[1] + bend[bone]![1],
      held[2] + turn[bone]![2],
    ];
  }
  return {
    ...posture,
    joints: { ...posture.joints, neck: added("neck"), head: added("head") },
  };
}
