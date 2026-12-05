import type {
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartBoundaryNetworkRegistry,
} from "@automovie/interface";
import {
  augmentRecoveryChartBoundaryNetwork,
} from "./augmentRecoveryChartBoundaryNetwork";
import { bindRecoveryChartBoundaryNetwork } from "./bindRecoveryChartBoundaryNetwork";
import {
  createRecoveryChartBoundaryNetworkRegistry,
} from "./createRecoveryChartBoundaryNetworkRegistry";

/**
 * Reconcile chart sides over declared physical keys and base-edge cut
 * fractions.
 */
export function reconcileRecoveryChartBoundaryNetwork(
  input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
): IAutoMovieRecoveryChartBoundaryNetwork.IResult {
  const context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult =
    createRecoveryChartBoundaryNetworkRegistry(input);
  context.maximumPointChange = augmentRecoveryChartBoundaryNetwork(
    input,
    context,
  );
  return bindRecoveryChartBoundaryNetwork(
    input,
    context,
  );
}
