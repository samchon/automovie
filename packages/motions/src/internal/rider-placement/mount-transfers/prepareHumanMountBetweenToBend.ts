import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanMountFoot } from "./IHumanMountFoot";
import { prepareHumanMountFlightTravel } from "./prepareHumanMountFlightTravel";

/** Prepare a flight whose landing knee hint follows the moving body. */
export function prepareHumanMountBetweenToBend(
  from: IHumanMountFoot,
  to: Pick<IHumanMountFoot, "ankle" | "yaw">,
  lift: number,
  over?: IAutoMovieVector3,
): (ratio: number, bend: IAutoMovieVector3) => IHumanMountFoot {
  const travel = prepareHumanMountFlightTravel(from, to, lift, over);
  return (ratio: number, bend: IAutoMovieVector3): IHumanMountFoot => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const { ankle, yaw } = travel(s);
    return {
      ankle,
      bend: AutoMovieEngineVector3.addScaled(
        from.bend,
        AutoMovieEngineVector3.subtract(bend, from.bend),
        s,
      ),
      yaw,
    };
  };
}
