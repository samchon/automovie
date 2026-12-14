import { AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";

import { visemeChannelWeights } from "./visemeChannelWeights";

/**
 * Layer viseme weights over an expression's channels: the mouth layer's sums
 * replace the authored values of every channel it sets.
 */
export function layerVisemeWeights(
  weights: Map<string, number>,
  visemes: IAutoMovieHumanVisemeWeights,
): void {
  for (const [name, weight] of visemeChannelWeights(visemes))
    weights.set(name, AutoMovieCoreKinematics.clampExpressionWeight(weight));
}
