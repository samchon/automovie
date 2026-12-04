import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieAngleRange } from "@automovie/interface";
import { HUMAN_TRUNK_POSE_CHEST } from "../../../compose/internal/HUMAN_TRUNK_POSE_CHEST";
import type { IHumanMountedPresentationRange } from "./IHumanMountedPresentationRange";

/*
 * The trunk turn the chest's and the spine's axial ranges allow to each side.
 * Returns: Each side's largest turn.
 * When the range-of-motion table gives the chest or the spine
 * no twist.
 */
export function humanMountedPresentationRange(): IHumanMountedPresentationRange {
  const chest: IAutoMovieAngleRange = humanMountedPresentationTwist("chest");
  const spine: IAutoMovieAngleRange = humanMountedPresentationTwist("spine");
  const share: number = HUMAN_TRUNK_POSE_CHEST;
  return {
    left: Math.max(0, Math.min(chest.max / share, spine.max / (1 - share))),
    right: Math.min(0, Math.max(chest.min / share, spine.min / (1 - share))),
  };
}

/*
 * A trunk joint's axial range from the range-of-motion table.
 */
function humanMountedPresentationTwist(bone: TwistBone): IAutoMovieAngleRange {
  const range: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineDefaultHumanoidRom[bone]?.twist;
  if (range === null || range === undefined)
    throw new Error(`The range-of-motion table gives the ${bone} no twist`);
  return range;
}

/*
 * The alternatives of `TwistBone`'s site.
 */
type TwistBone = "chest" | "spine";
