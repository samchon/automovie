import type {
  IAutoMovieFilmBeautyComposition,
  IAutoMovieFilmColorLayer,
} from "@automovie/interface";

import type { IMixedLayer } from "./IMixedLayer";
import { isDisplayBlendWeight } from "./isDisplayBlendWeight";

/**
 * Name the sources one sampled film picture is mixed from.
 *
 * The weights of the layers that fill the film sum to one; a layer with a
 * window lies over them and counts for no sum. A lone picture below full weight is
 * what a fade samples: opaque black, or with `transparent` a fully transparent
 * pixel, takes the rest. A fade to any other colour states that colour as a
 * layer. A weight outside [0, 1], an empty list and any other sum are refused
 * by name instead of being clamped or rendered as an opaque shot.
 *
 * This is bookkeeping on dimensionless weights before any pixels are mixed.
 * For N layers it visits each once and returns at most N + 1 sources.
 * N times the binary64 spacing at one allows one rounding per addition
 * near the required total. No layer count or image size cuts the list short.
 */
export function resolveFilmBeautyCompositionImplementation<
  Layer extends IMixedLayer,
>(
  layers: readonly (Layer | IAutoMovieFilmColorLayer)[],
  transparent: boolean = false,
): IAutoMovieFilmBeautyComposition<Layer> {
  if (layers.length === 0)
    throw new Error("A film picture requires at least one layer.");
  let sum: number = 0;
  const sources: IAutoMovieFilmBeautyComposition.ISource<Layer>[] = layers.map(
    (
      layer: Layer | IAutoMovieFilmColorLayer,
    ): IAutoMovieFilmBeautyComposition.ISource<Layer> => {
      if (!isDisplayBlendWeight(layer.weight))
        throw new Error(
          `Film beauty layer weight ${layer.weight} must be inside [0, 1].`,
        );
      if (isColor(layer)) {
        sum += layer.weight;
        return layer;
      }
      if (layer.window === undefined) sum += layer.weight;
      return { type: "picture", layer, weight: layer.weight };
    },
  );
  if (sources.length === 1 && sources[0]!.type === "picture") {
    if (sum !== 1)
      sources.push({
        type: "color",
        color: { r: 0, g: 0, b: 0, a: transparent ? 0 : 1, hex: "#000000" },
        weight: 1 - sum,
      });
  } else if (Math.abs(sum - 1) > sources.length * Number.EPSILON)
    throw new Error(
      `Film layer weights must sum to one, but ${layers.map((layer: Layer | IAutoMovieFilmColorLayer): number => layer.weight).join(" + ")} is ${sum}.`,
    );
  return { sources };

  function isColor(
    layer: Layer | IAutoMovieFilmColorLayer,
  ): layer is IAutoMovieFilmColorLayer {
    return "type" in layer && layer.type === "color";
  }
}
