import type { IAutoMovieFilmView } from "@automovie/interface";

/**
 * A shot's flames, built and mounted on their props.
 *
 * `AutoMovieRenderFlame.prepare` returns it. The caller owns it until
 * `dispose`. Each cue's mesh is named `flame:<node>/<cue id>` and parented to
 * its prop's model object at the emitter frame, so a host finds it by that name
 * in the scene it mounted, as the semantic mask does.
 */
export interface IAutoMovieRenderFlamesObject {
  /** Present the retained shot at the selected instant or limit. */
  apply(view: Pick<IAutoMovieFilmView, "shotId" | "flames">): void;

  /** Detach the meshes and release their geometries and materials; idempotent. */
  dispose(): void;
}
