import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The solved toe joints' world positions for a crutch posture. Stairs and the
 * level walk share this forward-kinematics read; each law keeps its own tread
 * or floor bearing threshold.
 */
export function prepareReadCrutchToePositions(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => HumanContactWindow.Toes {
  return (posture: IAutoMovieMotionHumanPosture): HumanContactWindow.Toes => {
    const placed: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, posture).pose,
      TOE_BONES,
    );
    return {
      leftFoot: placed[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
      rightFoot: placed[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
    };
  };
}

const TOE_BONES: readonly AutoMovieHumanoidBone[] = ["leftToes", "rightToes"];
