import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";

/**
 * One draw call's picture of a subject, as {@link createDrawFilm} plans it:
 * which shot it shows, and for a film picture its transition's layers.
 *
 * {@link prepareDrawFilm} places, draws and holds the layers before the shown
 * one and accumulates the shown layer's samples, and returns the operation
 * that draws the shown layer once the host has placed it.
 */
export interface IDrawFilm<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
> {
  readonly filler?: IPlanDrawPictureResult["filler"];

  /** What the picture is drawn with. */
  readonly props: AutoMovieRenderDrawFilm.IProps<TRenderer>;

  /** Place the entries checked together for this draw, including held layers. */
  readonly place?: AutoMovieRenderDraw.IPreparedPicture["place"];

  /** The layers a film picture composites, or null for one placement. */
  readonly layers: IAutoMoviePlaybackLayer[] | null;

  /** The drawable layers of this transition, or null for one placement. */
  readonly composition: AutoMovieRenderDraw.ILayerComposition | null;

  /** The picture's placed entry and shot, or null without a cut. */
  readonly placed: IPlanDrawPictureResult["placed"];

  /**
   * Whether the shown layer is a transition's outgoing shot, which `seekShot`
   * places off the film clock.
   */
  readonly byShot: boolean;
}
