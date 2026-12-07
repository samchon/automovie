import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import { sourced } from "./source-human-layers/sourced";

/** Tag authored whole-film, value, and factory layers in declaration order. */
export function sourceHumanLayers(
  layers: IAutoMovieMotionHumanPerformance.IInput["layers"],
): IAutoMovieMotionHumanPerformanceState.ILayersOf[] {
  return Object.entries(layers ?? {}).map(
    ([subject, given]: [
      string,
      readonly IAutoMovieMotionHumanLayer.IInput[],
    ]): IAutoMovieMotionHumanPerformanceState.ILayersOf => ({
      subject,
      layers: given.map(
        (
          input: IAutoMovieMotionHumanLayer.IInput,
        ): IAutoMovieMotionHumanPerformanceState.ILayerState => ({
          source: sourced(input),
        }),
      ),
    }),
  );
}
