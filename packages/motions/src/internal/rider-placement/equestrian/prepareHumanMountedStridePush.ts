import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IHumanRideHandsMaterialGrip } from "../riding/IHumanRideHandsMaterialGrip";

/**
 * A held grip moved along its own axis, toward what it leads and back, once a
 * stride: a jockey's hand ride along the reins.
 * Parameter stride: The stride, seconds.
 * Returns: A reader of the grip where the carrier has it, the seconds into
 * the stride clock and how far the hands go each way (metres), giving the
 * moved grip.
 */
export function prepareHumanMountedStridePush(
  stride: number,
): (
  grip: IHumanRideHandsMaterialGrip,
  t: number,
  reach: number,
) => IHumanRideHandsMaterialGrip {
  return (
    grip: IHumanRideHandsMaterialGrip,
    t: number,
    reach: number,
  ): IHumanRideHandsMaterialGrip => {
    if (grip.axis === undefined || reach === 0) return grip;
    return {
      ...grip,
      point: AutoMovieEngineVector3.add(
        grip.point,
        AutoMovieEngineVector3.scale(
          grip.axis,
          reach * Math.sin((2 * Math.PI * t) / stride),
        ),
      ),
    };
  };
}
