import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

/*
 * Each performer's layers as tagged sources: a bare layer runs the whole film,
 * and a layer with a window runs in it.
 */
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

/*
 * One layer as a tagged source.
 */
function sourced(
  input: IAutoMovieMotionHumanLayer.IInput,
): IAutoMovieMotionHumanLayerSource {
  if (input.type !== undefined) return input;
  if (input.layer === undefined) return { type: "wholeFilm", layer: input };
  const { layer, start: from, end: to, fade, anchor } = input;
  return typeof layer === "function"
    ? { type: "factory", factory: layer, start: from, end: to, fade, anchor }
    : { type: "value", layer, start: from, end: to, fade, anchor };
}
