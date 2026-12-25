import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import { mountShotEffectSource } from "../internal/drawn-sources/mountShotEffectSource";
import { mountSoftPropSource } from "../internal/drawn-sources/mountSoftPropSource";
import { mountSurfaceSource } from "../internal/drawn-sources/mountSurfaceSource";
import type { IAutoMovieRenderDrawnSource } from "./IAutoMovieRenderDrawnSource";
import type { IAutoMovieRenderShotEffects } from "./IAutoMovieRenderShotEffects";
import type { IAutoMovieRenderSurfaces } from "./IAutoMovieRenderSurfaces";

/** Make what a film lists in `drawn`. */
export namespace AutoMovieRenderDrawnSource {
  /** Draw the soft surfaces that a reader gives for each placement. */
  export function softProps(
    id: string,
    read: (
      placed: IAutoMovieRenderDrawnSource.IPlacement,
    ) => readonly IAutoMovieRenderSoftPropFrame[],
  ): IAutoMovieRenderDrawnSource {
    return { id, mount: (stage) => mountSoftPropSource(stage, read) };
  }

  /**
   * Draw surfaces at several levels.
   *
   * `detail` limits how far a level may depart from the finest one on the
   * delivered picture and how soon it may change. The level depends on the
   * second alone, so playback, a seek, a part of a delivery and another frame
   * rate show the same surface. The delivery window that the film leaves on its
   * camera is part of the picture. Without `playback`, whose camera chooses the
   * levels, nothing is drawn and the scene says so by `surface-undrawn`.
   */
  export function surfaces(
    id: string,
    surfaces: IAutoMovieRenderSurfaces,
  ): IAutoMovieRenderDrawnSource {
    return { id, mount: (stage) => mountSurfaceSource(stage, id, surfaces) };
  }

  /**
   * Draw each shot's particle effects and fluid features, by shot id.
   *
   * Every one is built once. The placed shot's are sampled at its own second
   * through the camera, and every other shot's are hidden. A film second shows
   * the play on screen, and without `playback` every shot at the film second.
   */
  export function shotEffects(
    id: string,
    shots: Readonly<Record<string, IAutoMovieRenderShotEffects>>,
  ): IAutoMovieRenderDrawnSource {
    return { id, mount: (stage) => mountShotEffectSource(stage, shots) };
  }
}
