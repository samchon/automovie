import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import type { IStrikingLegSeed } from "./IStrikingLegSeed";
import { readStrikingLegBend } from "./readStrikingLegBend";

/**
 * Bind the fixed ankle, rotation, knee hint and planted forefoot alone for
 * repeated goal readings.
 */
export function prepareStrikingLegSeed(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  bearing: boolean,
): IStrikingLegSeed {
  return {
    point: { ...foot.ankle },
    rotation: { ...foot.rotation },
    bend: readStrikingLegBend(body, foot),
    planted: bearing,
    contact: bearing
      ? { ...prepareHumanFootOffset(body, side, "mtp")() }
      : undefined,
  };
}
