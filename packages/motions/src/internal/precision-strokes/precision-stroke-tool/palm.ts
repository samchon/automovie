import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IPrecisionStrokeToolStrokeTool,
} from "../IPrecisionStrokeToolStrokeTool";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import {
  prepareFrame as humanHandPrepareFrame,
} from "../../hand-placement/human-hand/prepareFrame";

/**
 * The palm's normal in the hand bone's frame at the entry pose.
 */
export function palm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  entry: IAutoMoviePose,
): IAutoMovieVector3 {
  const hand: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [hand])(entry);
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(
      bones[AutoMovieEngineBoneIndex[hand]]!.worldRotation,
    ),
    humanHandPrepareFrame(body, side, "palm")(bones).normal,
  );
}

export type { IPrecisionStrokeToolStrokeTool } from "./IPrecisionStrokeToolStrokeTool";
