import { prepareFlameRendering } from "../../internal/surface-shaders/prepareFlameRendering";
import type { IAutoMovieRenderFlamesObject } from "./IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "./IAutoMovieRenderPrepareFlamesProps";

/** Public operations for Auto Movie Render Flame. */
export namespace AutoMovieRenderFlame {
  /** Mount resolved flame surfaces. Dispose the returned object with the shot. */
  export function prepare(
    props: IAutoMovieRenderPrepareFlamesProps,
  ): IAutoMovieRenderFlamesObject {
    return prepareFlameRendering(props);
  }
}
