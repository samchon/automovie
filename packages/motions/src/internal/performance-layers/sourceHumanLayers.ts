import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

/** List each performer's declared layers in declaration order. */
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
          source: IAutoMovieMotionHumanLayer.IInput,
        ): IAutoMovieMotionHumanPerformanceState.ILayerState => ({ source }),
      ),
    }),
  );
}
