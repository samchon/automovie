import type {
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySlabGraph,
} from "@automovie/interface";

import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

/**
 * Observe which supplied boundary loops share a component in one open scalar
 * slab. The result groups original boundary ordinals and records unsupported
 * source incidence or defects. Malformed source or query data throws.
 */
export function observeRecoverySlabGraph(
  input: IAutoMovieRecoverySlabGraph.IObserveInput,
): IAutoMovieRecoverySlabConnectivityGroup[] {
  return prepareRecoverySlabGraph(input)(input);
}
