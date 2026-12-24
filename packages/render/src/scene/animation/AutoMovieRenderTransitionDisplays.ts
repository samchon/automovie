import type {
  IAutoMovieFilmBeautyLayer,
  IAutoMovieFilmColorLayer,
  IAutoMovieFilmDisplayTextureResidency,
  IAutoMovieFilmStack,
} from "@automovie/interface";
import type * as THREE from "three";

import type { ITransitionDisplays } from "../../internal/film-compositing/ITransitionDisplays";
import { compositeTransitionDisplays } from "../../internal/film-compositing/compositeTransitionDisplays";
import { createTransitionDisplays } from "../../internal/film-compositing/createTransitionDisplays";
import { disposeTransitionDisplays } from "../../internal/film-compositing/disposeTransitionDisplays";
import { drawTransitionOverlay } from "../../internal/film-compositing/drawTransitionOverlay";
import { holdTransitionDisplay } from "../../internal/film-compositing/holdTransitionDisplay";
import { mixStraightAlpha } from "../../internal/film-compositing/mixStraightAlpha";
import { readTransitionDisplaysResidency } from "../../internal/film-compositing/readTransitionDisplaysResidency";

/**
 * The canvas pictures of a transition's layers, held one at a time and then
 * composited through `AutoMovieRenderTransitionDisplays.composite`, so layers
 * whose placement must be awaited reach the synchronous transition compositor.
 *
 * `hold` copies the canvas, as the last draw left it, into a numbered slot.
 * `composite` hands each layer's slot to
 * `AutoMovieRenderTransitionDisplays.composite` as that layer's source, which
 * replays the held bytes onto the canvas with a raw copy and mixes them in
 * `renderDisplayComposite`: two complementary layers dissolve, one
 * fractional layer fades toward opaque black, or with `transparent` toward
 * alpha 0. A replay writes the held bytes unchanged, so the compositor sees
 * exactly the display bytes each layer drew.
 *
 * `overlay` is an empty scene a host attaches a picture's display overlays to,
 * such as the witness cubes of its diagnostics, and `over` draws it onto the
 * canvas after the composite without clearing, so an overlay stands at full
 * strength over a dissolve or a fade instead of being mixed with a layer. An
 * overlay's materials state display colours and ignore depth, as the witness
 * cubes do, so it draws as the film response stage draws its overlays.
 *
 * Each slot's copy is made at the drawing buffer's size on its first hold and
 * remade when that size changes. The owner holds its own fade and dissolve
 * compositors, resized to the drawing buffer at each composite; `dispose`
 * releases the copies, the replay program and both compositors.
 */
export class AutoMovieRenderTransitionDisplays {
  /**
   * The scene a picture's display overlays are attached to while `over` draws
   * them; it holds nothing else.
   */
  public readonly overlay: THREE.Scene;

  /** The held copies, the replay program and the compositors. */
  private readonly displays_: ITransitionDisplays;

  /**
   * Mix two straight-alpha RGBA byte pixels at a weight, as
   * `renderDisplayComposite` mixes a dissolve or a fade, and return the
   * straight-alpha result in bytes.
   *
   * Each pixel's colour is first associated with its alpha (colour times alpha
   * over 255) in linear light, the associated colours and the alphas are mixed with the same
   * weight, `(1 - weight) * outgoing + weight * incoming`, and the colour is
   * divided by the mixed alpha back into straight colour, 0 where the mixed
   * alpha is 0, each rounded to the nearest byte. Mixing straight colour
   * instead lets a transparent pixel's black pull down every half-covered edge,
   * a dark fringe when the layer is composited (Porter and Duff, "Compositing
   * Digital Images", 1984). Half of white over black gives half the light.
   *
   * With `incoming` null the mix is a fade toward a fully transparent pixel:
   * associated colour and alpha fall together, so the straight colour stays the
   * outgoing pixel's own and only its alpha falls.
   *
   * It throws for a weight outside `[0, 1]`.
   */
  public static mixStraightAlpha(
    outgoing: readonly [number, number, number, number],
    incoming: readonly [number, number, number, number] | null,
    weight: number,
  ): [number, number, number, number] {
    return mixStraightAlpha(outgoing, incoming, weight);
  }

  /** Put the quad in its scene; nothing is allocated on the GPU yet. */
  public constructor() {
    this.displays_ = createTransitionDisplays();
    this.overlay = this.displays_.overlay;
  }

  /** Copy the canvas picture the last draw left into `slot`. */
  public hold(renderer: THREE.WebGLRenderer, slot: number): void {
    holdTransitionDisplay(this.displays_, renderer, slot);
  }

  /**
   * Composite the held layers and plain colours onto the canvas: each layer
   * names the slot its picture was held in and carries its weight.
   */
  public composite(
    renderer: THREE.WebGLRenderer,
    layers: readonly (
      | AutoMovieRenderTransitionDisplays.IHeldLayer
      | IAutoMovieFilmColorLayer
    )[],
    transparent: boolean,
  ): void {
    compositeTransitionDisplays(this.displays_, renderer, layers, transparent);
  }

  /**
   * Draw `overlay` onto the canvas through `camera` over what the canvas holds,
   * without clearing it; the renderer's clear policy and target are restored.
   * An empty overlay draws nothing.
   */
  public over(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
    drawTransitionOverlay(this.displays_, renderer, camera);
  }

  /** Release the copies, the replay program and the compositor states. */
  public dispose(): void {
    disposeTransitionDisplays(this.displays_);
  }

  /**
   * The compositor storage this owner holds for render-budget hosts: each
   * compositor's three RGBA8 display copies at their current extent.
   */
  public residency(): IAutoMovieFilmDisplayTextureResidency[] {
    return readTransitionDisplaysResidency(this.displays_);
  }
}
export namespace AutoMovieRenderTransitionDisplays {
  /** A beauty layer whose picture was held in one copy slot. */
  export interface IHeldLayer extends IAutoMovieFilmBeautyLayer {
    /** The copy slot the layer's picture was held in. */
    slot: number;

    /**
     * The part of the film to which the picture is limited, over the layers
     * before it. Absent, all of the film.
     */
    window?: IAutoMovieFilmStack.IWindow;
  }
}
