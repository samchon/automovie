import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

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

/** Tag one layer without changing an already tagged source. */
function sourced(
  input: IAutoMovieMotionHumanLayer.IInput,
): IAutoMovieMotionHumanLayerSource {
  if (input.type !== undefined) return input;
  if (input.layer === undefined) return { type: "wholeFilm", layer: input };
  const { layer, start, end, fade, anchor } = input;
  return typeof layer === "function"
    ? { type: "factory", factory: layer, start, end, fade, anchor }
    : { type: "value", layer, start, end, fade, anchor };
}
