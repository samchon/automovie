import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IPrepareMountTreadCandidate } from "./IPrepareMountTreadCandidate";
import type { ITread } from "./ITread";
import { prepareMountTread } from "./prepareMountTread";

/**
 * Prefer the placement with the greatest margin to both ends of its interval.
 */
export function footprint(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  { side, plate, iron }: Pick<ITread, "side" | "plate" | "iron">,
  rotation: IAutoMovieQuaternion,
): IPrepareMountTreadCandidate | undefined {
  return prepareMountTread({
    body,
    pose,
    side,
    plate,
    iron,
    rotation,
    depth: 0,
  }).reduce<IPrepareMountTreadCandidate | undefined>(
    (best, current) =>
      best === undefined ||
      current.range[1] - current.range[0] > best.range[1] - best.range[0]
        ? current
        : best,
    undefined,
  );
}
