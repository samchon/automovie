import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

/*
 * The tagged sources of a performance's layers, read before placement so
 * early anchors and the final display read the same source.
 */
export namespace normalizeHumanPerformanceLayers {
  /*
   * Each performer's layers under their source tags.
   */
  export function input(
    layers: IAutoMovieMotionHumanPerformance.IInput["layers"],
  ): ReadonlyMap<string, readonly IAutoMovieMotionHumanLayerSource[]> {
    const sources: Map<string, readonly IAutoMovieMotionHumanLayerSource[]> =
      new Map();
    for (const [subject, layersForSubject] of Object.entries(layers ?? {}))
      sources.set(subject, layersForSubject.map(source));
    return sources;
  }

  /*
   * The tagged source of one layer. Untagged layers predate the tag: a bare
   * layer plays the whole film, and a scheduled one names its layer or the
   * factory that builds it from its window.
   */
  export function source(
    input: IAutoMovieMotionHumanLayer.IInput,
  ): IAutoMovieMotionHumanLayerSource {
    if (input.type !== undefined) return input;
    if (input.layer === undefined) return { type: "wholeFilm", layer: input };
    const { layer, from, to, fade, anchor } = input;
    return typeof layer === "function"
      ? { type: "factory", factory: layer, from, to, fade, anchor }
      : { type: "value", layer, from, to, fade, anchor };
  }
}
