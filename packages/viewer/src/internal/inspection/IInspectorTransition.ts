import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawFilm,
} from "@automovie/render";
import type * as THREE from "three";

import type { IInspectorTransitionDisplays } from "./IInspectorTransitionDisplays";

/**
 * The inspector's placement of a subject at a painted second and its half of a
 * film picture inside a transition, so the Viewer paints the frame and keeps
 * the records the draw page delivers and captures at the same second.
 *
 * `placeInspectorTransition` plans the second by
 * `AutoMovieRenderDraw.planPicture` and places the shot the picture shows most
 * of last, by `seekShot` when it is a transition's outgoing shot and by `seek`
 * otherwise, so the mount's diagnostics, marks, camera and every picture of one
 * shot follow that shot. For a request whose picture mixes shots, by
 * `AutoMovieRenderDraw.blendsTransition` as on the draw page, on a WebGL
 * compositor, it first
 * places, paints and holds every other layer of positive weight on its own
 * entry's clock, the outgoing shot in slot 0 and the live entry in slot 1,
 * running the subject's drawing work after each placement. A layer of weight 0
 * is neither painted nor held; when it is the shown layer, it is still placed
 * for the frame's records. Several pictures of one second share each placement
 * and hold their own copies. `finishInspectorTransition`, in the mount's paint
 * after the shown layer's records, paints the shown layer when it has weight,
 * holds it, and composites the held layers by their weights through
 * `AutoMovieRenderTransitionDisplays`; a picture none of whose layers has
 * weight, a fade's midpoint, is the cleared canvas. The witness cubes then go
 * to `displays.overlay` and `overInspectorTransition` draws them over the
 * composite at full strength. Any other picture is painted by the mount as one
 * shot, which `alone` names, and `finishInspectorTransition` does nothing.
 *
 * The Viewer paints each layer through `drawInspectorPass`, as it does outside
 * transitions: as one sample while playing, and from every sample of its shutter
 * and lens once a paused picture is drawn as delivered.
 *
 * @template TRenderer The compositor's renderer, the page's
 *   `THREE.WebGLRenderer` unless a caller composites with another, as
 *   `AutoMovieRenderDrawFilm` takes it.
 */
export interface IInspectorTransition<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
> {
  /**
   * The held layers of the planned picture and its overlay, the scene a
   * composited picture's witness cubes are attached to.
   */
  readonly displays: IInspectorTransitionDisplays<TRenderer>;

  /**
   * The transition picture's drawn layers, slots and weights from
   * `AutoMovieRenderDraw.composeLayers`, or null outside a composited
   * transition.
   */
  composition: AutoMovieRenderDraw.ILayerComposition | null;

  /** The colour of a film gap at the planned second, or absent. */
  filler?: AutoMovieRenderDraw.IPlanPicture["filler"];

  /**
   * The shown layer of the planned second, or null outside a transition.
   */
  shown: IAutoMoviePlaybackLayer | null;

  /**
   * The shot the picture shows alone where the film mixes it with others, or
   * null.
   */
  alone: string | null;

  /**
   * The compositor of the picture being painted, or null.
   */
  compositor: TRenderer | null;

  /**
   * Whether the transition was disposed, after which nothing is painted or
   * held.
   */
  disposed: boolean;
}
