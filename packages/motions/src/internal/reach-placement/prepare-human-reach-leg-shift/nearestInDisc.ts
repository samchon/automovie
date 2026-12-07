import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IReachDisc } from "./IReachDisc";
import { ZERO } from "../../reference-frames/ZERO";

export function nearestInDisc({ center, radius }: IReachDisc): IAutoMovieVector3 {
  const distance: number = AutoMovieEngineVector3.length(center);
  return distance <= radius
    ? ZERO
    : AutoMovieEngineVector3.scale(center, (distance - radius) / distance);
}
