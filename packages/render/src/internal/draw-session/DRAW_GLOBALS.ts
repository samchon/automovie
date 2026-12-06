import type { AutoMovieRenderDrawGlobals } from "../../draw/AutoMovieRenderDrawGlobals";

/**
 * The two names a draw page and its host share on the page's global object:
 * `props`, where the host's init script puts the injected props before the
 * page loads, and `draw`, where {@link installDraw} puts the draw function the
 * host calls. Both start with `__automovie` so they cannot collide with a
 * page's own globals.
 */
export const DRAW_GLOBALS: AutoMovieRenderDrawGlobals.INames = {
  props: "__automovieDrawProps",
  draw: "__automovieDraw",
};
