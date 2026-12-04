import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieQuaternion,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

/**
 * A planted or unplanted sole goal whose target lies in world metres.
 */
export function prepareSurfaceBoardAnkle(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  sole: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
) => Omit<IAutoMovieHumanLimbGoal, "bend"> {
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "sole",
  )();
  return (
    sole: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ): Omit<IAutoMovieHumanLimbGoal, "bend"> => ({
    point: AutoMovieEngineVector3.subtract(
      sole,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    ),
    rotation,
    contact,
    planted,
  });
}
