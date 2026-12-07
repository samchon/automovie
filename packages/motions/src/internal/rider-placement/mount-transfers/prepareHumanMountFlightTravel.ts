import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanMountFoot } from "./IHumanMountFoot";

/** Prepare the ankle path and turn for a flight with its own knee pole. */
export function prepareHumanMountFlightTravel(
  from: Pick<IHumanMountFoot, "ankle" | "yaw">,
  to: Pick<IHumanMountFoot, "ankle" | "yaw">,
  lift: number,
  over: IAutoMovieVector3 | undefined,
): (ratio: number) => Pick<IHumanMountFoot, "ankle" | "yaw"> {
  // The way across the middle, which only the two placements fix.
  const across: IAutoMovieVector3 | undefined =
    over === undefined
      ? undefined
      : AutoMovieEngineVector3.subtract(
          over,
          AutoMovieEngineVector3.prepareLerp(from.ankle, to.ankle)(0.5),
        );
  const dx: number = to.ankle.x - from.ankle.x;
  const dy: number = to.ankle.y - from.ankle.y;
  const dz: number = to.ankle.z - from.ankle.z;
  const turn: number = to.yaw - from.yaw;
  return (s: number): Pick<IHumanMountFoot, "ankle" | "yaw"> => {
    const along: number = s - Math.sin(2 * Math.PI * s) / (2 * Math.PI);
    const line: IAutoMovieVector3 = {
      x: from.ankle.x + dx * along,
      y: from.ankle.y + dy * s,
      z: from.ankle.z + dz * along,
    };
    const ankle: IAutoMovieVector3 =
      across === undefined
        ? line
        : AutoMovieEngineVector3.add(
            line,
            AutoMovieEngineVector3.scale(across, 4 * s * (1 - s)),
          );
    return {
      ankle: { ...ankle, y: ankle.y + lift * Math.sin(Math.PI * s) },
      yaw: from.yaw + turn * s,
    };
  };
}
