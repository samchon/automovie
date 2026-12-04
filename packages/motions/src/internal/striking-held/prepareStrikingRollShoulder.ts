import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";

/**
 * Bind the chosen upper-arm bone demand and read its shoulder position from
 * the posed trunk, with limb goals cleared.
 */
export function prepareStrikingRollShoulder(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(context.body, [
      side === "left" ? "leftUpperArm" : "rightUpperArm",
    ]);
  const upperArm: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    trunk(posture)[upperArm]!.worldPosition;
}
