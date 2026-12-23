import type {
  AutoMovieGuidePass,
  IAutoMovieFilmBeautyComposition,
  IAutoMovieFilmColorLayer,
} from "@automovie/interface";
import * as THREE from "three";

import type { IDisplayCompositor } from "./IDisplayCompositor";
import type { IDisplayFlat } from "./IDisplayFlat";
import type { IDisplayFrame } from "./IDisplayFrame";
import type { IFilmFrameCompositors } from "./IFilmFrameCompositors";
import { renderDisplayComposite } from "./renderDisplayComposite";
import { resizeDisplayCompositor } from "./resizeDisplayCompositor";
import { resolveFilmBeautyCompositionImplementation } from "./resolveFilmBeautyCompositionImplementation";

/**
 * Render already sampled film layers through one beauty boundary.
 *
 * Layer sample fields are opaque to this owner. An optional preparation
 * callback samples the selected source before its draw, including each source
 * of a mix. The render callback owns its reversible pass configuration.
 * Any number of pictures and plain colours mix at their own weights. Input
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
export function renderFilmFrame<Layer extends { weight: number }>(
  renderer: THREE.WebGLRenderer,
  compositors: IFilmFrameCompositors,
  layers: readonly (Layer | IAutoMovieFilmColorLayer)[],
  pass: AutoMovieGuidePass,
  renderLayer: (
    layer: Omit<Layer, "weight"> & { weight: number },
    pass: AutoMovieGuidePass,
  ) => void,
  prepareLayer?: (layer: Omit<Layer, "weight"> & { weight: number }) => void,
  transparent: boolean = false,
): void {
  const { sources }: IAutoMovieFilmBeautyComposition<Layer> =
    resolveFilmBeautyCompositionImplementation<Layer>(layers, transparent);
  if (pass !== "beauty") throw new Error("Structural passes draw the selected production layer directly.");
  const frames: IDisplayFrame[] = [];
  const flats: IDisplayFlat[] = [];
  for (const source of sources)
    if (source.type === "picture")
      frames.push({
        weight: source.weight,
        draw: (): void => {
          prepareLayer?.(source.layer);
          renderLayer(source.layer, pass);
        },
      });
    else if (frames.length === 0 && sources.every(isColor))
      frames.push({
        weight: source.weight,
        draw: (): void => fill(source),
      });
    else flats.push({ weight: source.weight, bytes: displayBytes(source) });
  if (frames.length + flats.length === 1) {
    frames[0]!.draw();
    return;
  }
  const compositor: IDisplayCompositor =
    frames.length === 1 ? compositors.fade : compositors.dissolve;
  const size: THREE.Vector2 = renderer.getDrawingBufferSize(
    new THREE.Vector2(),
  );
  resizeDisplayCompositor(compositor, size.x, size.y);
  renderDisplayComposite(compositor, renderer, frames, flats);

  function isColor(
    source: IAutoMovieFilmBeautyComposition.ISource<Layer>,
  ): boolean {
    return source.type === "color";
  }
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
  function displayBytes({ color }: IAutoMovieFilmColorLayer): IDisplayFlat["bytes"] {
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
