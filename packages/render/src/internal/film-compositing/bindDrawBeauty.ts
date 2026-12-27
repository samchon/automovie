import type * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IDrawBeauty } from "./IDrawBeauty";
import { compositeBeautyLayers } from "./compositeBeautyLayers";
import { disposeTransitionDisplays } from "./disposeTransitionDisplays";
import { drawBeautyLayer } from "./drawBeautyLayer";
import { drawBeautyOverlay } from "./drawBeautyOverlay";
import { drawBeautyPlate } from "./drawBeautyPlate";
import { holdBeautyLayer } from "./holdBeautyLayer";
import { sampleDrawBeauty } from "./sampleDrawBeauty";

/** The stages of a film picture as the picture draws through them, bound once. */
export function bindDrawBeauty(
  beauty: IDrawBeauty,
): AutoMovieRenderDrawFilm.IHeldBeauty {
  return {
    overlay: beauty.displays.overlay,
    sample: (layer): ReturnType<typeof sampleDrawBeauty> =>
      sampleDrawBeauty(beauty, layer),
    draw: (props): void => drawBeautyLayer(beauty, props),
    plate: (props): void => drawBeautyPlate(beauty, props),
    hold: (slot: number): void => holdBeautyLayer(beauty, slot),
    composite: (layers, transparent: boolean): void =>
      compositeBeautyLayers(beauty, layers, transparent),
    over: (camera: THREE.Camera): void => drawBeautyOverlay(beauty, camera),
    dispose: (): void => disposeTransitionDisplays(beauty.displays),
  };
}
