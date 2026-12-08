import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanLayerSource,
} from "@automovie/interface";

/** Tag one layer without changing an already tagged source. */
export function sourced(
  input: IAutoMovieMotionHumanLayer.IInput,
): IAutoMovieMotionHumanLayerSource {
  if (input.type !== undefined) return input;
  if (input.layer === undefined) return { type: "wholeFilm", layer: input };
  const { layer, start, end, fade, anchor } = input;
  return typeof layer === "function"
    ? { type: "factory", factory: layer, start, end, fade, anchor }
    : { type: "value", layer, start, end, fade, anchor };
}
