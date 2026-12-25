import type {
  IAutoMovieFilmBeautyComposition,
  IAutoMovieFilmColorLayer,
} from "@automovie/interface";
import * as THREE from "three";

import type { IDisplayCompositor } from "./IDisplayCompositor";
import type { IDisplayFlat } from "./IDisplayFlat";
import type { IDisplayFrame } from "./IDisplayFrame";
import type { IFilmFrameCompositors } from "./IFilmFrameCompositors";
import type { IMixedLayer } from "./IMixedLayer";
import { renderDisplayComposite } from "./renderDisplayComposite";
import { resizeDisplayCompositor } from "./resizeDisplayCompositor";
import { resolveFilmBeautyCompositionImplementation } from "./resolveFilmBeautyCompositionImplementation";

/**
 * Render already sampled film layers through one beauty boundary.
 *
 * Layer sample fields are opaque to this owner. An optional preparation
 * callback samples the selected source before its draw, including each source
 * of a mix. The render callback owns its reversible pass configuration.
 * Any number of pictures and plain colours mix at their own weights. A picture
 * with a window lies over those before it, and the colours lie under it. Input
 * admission happens before either callback can alter the display. With
 * `transparent`, a lone fractional layer falls toward a fully transparent
 * pixel instead of opaque black, so its straight colour stays its own and only
 * its alpha falls; pictures mix associated colour and alpha either way.
 *
 * The sampled film inputs are explicit. Interactive display-clock updates and
 * inspection CLI timestamp filenames remain host observations rather than
 * deterministic delivered-frame identity.
 *
 * The caller owns the compositors a beauty frame mixes in; they are resized to
 * the drawing buffer here.
 */
export function renderFilmFrame<Layer extends IMixedLayer>(
  renderer: THREE.WebGLRenderer,
  compositors: IFilmFrameCompositors,
  layers: readonly (Layer | IAutoMovieFilmColorLayer)[],
  renderLayer: (layer: Omit<Layer, "weight"> & { weight: number }) => void,
  prepareLayer?: (layer: Omit<Layer, "weight"> & { weight: number }) => void,
  transparent: boolean = false,
): void {
  const { sources }: IAutoMovieFilmBeautyComposition<Layer> =
    resolveFilmBeautyCompositionImplementation<Layer>(layers, transparent);
  const frames: IDisplayFrame[] = [];
  const colors: IAutoMovieFilmColorLayer[] = [];
  for (const source of sources)
    if (source.type === "picture")
      frames.push({
        weight: source.weight,
        window: source.layer.window,
        draw: (): void => {
          prepareLayer?.(source.layer);
          renderLayer(source.layer);
        },
      });
    else colors.push(source);
  const above: number = frames.findIndex(
    ({ window }: IDisplayFrame): boolean => window !== undefined,
  );
  const under: IDisplayFrame[] = above < 0 ? frames : frames.slice(0, above);
  // The lowest source is drawn, so a colour is where no picture fills the film.
  const lowest: IAutoMovieFilmColorLayer | undefined =
    under.length === 0 ? colors.shift() : undefined;
  const [first, ...rest]: IDisplayFrame[] = lowest
    ? [{ weight: lowest.weight, draw: (): void => fill(lowest) }]
    : under;
  const over: (IDisplayFrame | IDisplayFlat)[] = [
    ...rest,
    ...colors.map(
      (color): IDisplayFlat => ({
        weight: color.weight,
        bytes: displayBytes(color),
      }),
    ),
    ...(above < 0 ? [] : frames.slice(above)),
  ];
  if (over.length === 0) {
    first!.draw();
    return;
  }
  const compositor: IDisplayCompositor =
    frames.length <= 1 ? compositors.fade : compositors.dissolve;
  const size: THREE.Vector2 = renderer.getDrawingBufferSize(
    new THREE.Vector2(),
  );
  resizeDisplayCompositor(compositor, size.x, size.y);
  renderDisplayComposite(compositor, renderer, [first!, ...over], transparent);

  function fill({ color }: IAutoMovieFilmColorLayer): void {
    const prior: THREE.Color = renderer.getClearColor(new THREE.Color());
    const alpha: number = renderer.getClearAlpha();
    renderer.setClearColor(
      new THREE.Color().setRGB(
        color.r,
        color.g,
        color.b,
        THREE.LinearSRGBColorSpace,
      ),
      color.a ?? 1,
    );
    renderer.clear();
    renderer.setClearColor(prior, alpha);
  }
  function displayBytes(
    { color }: IAutoMovieFilmColorLayer,
  ): IDisplayFlat["bytes"] {
    const { r, g, b }: THREE.RGB = new THREE.Color()
      .setRGB(color.r, color.g, color.b, THREE.LinearSRGBColorSpace)
      .getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
    return [
      Math.round(255 * r),
      Math.round(255 * g),
      Math.round(255 * b),
      Math.round(255 * (color.a ?? 1)),
    ];
  }
}
