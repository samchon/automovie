import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * The solved toe joints' world positions for a crutch posture. Stairs and the
 * level walk share this forward-kinematics read; each law keeps its own tread
 * or floor bearing threshold.
 */
export function readCrutchToePositions(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): HumanContactWindow.Toes {
  const placed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
    undefined,
    TOE_BONES,
  );
  return {
    leftFoot: placed.get("leftToes")!.worldPosition,
    rightFoot: placed.get("rightToes")!.worldPosition,
  };
}

const TOE_BONES: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>(["leftToes", "rightToes"]);
