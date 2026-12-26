import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawDepthResult,
  IAutoMovieDrawDescription,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawFlowResult,
  IAutoMovieDrawMovementCall,
  IAutoMovieDrawMovementResult,
  IAutoMovieDrawResult,
} from "@automovie/interface";

/**
 * The draw-only function a page installs under `AutoMovieRenderDrawGlobals.names().draw`,
 * which every host calls to get pictures: describe the subject, then draw
 * one call at a time.
 *
 * `AutoMovieRenderDraw.installAutoMovieDraw` provides it; `AutoMovieRenderDrawSession` calls it from Node
 * through the browser driver. `draw` and `drawToEndpoint` calls may overlap:
 * they share one scene and one renderer, so the page draws them one at a time
 * in call order and lets the next one place while a picture is read back.
 */
export interface IAutoMovieRenderDrawFunction {
  /** Create the injected subject if it is not yet, and describe it. */
  describe(): Promise<IAutoMovieDrawDescription>;

  /** Draw one picture. */
  draw(
    call: IAutoMovieDrawCall,
    deep?: "srgb" | "pq" | "hlg",
  ): Promise<IAutoMovieDrawResult>;

  /**
   * Draw one picture, upload its raw top-down RGBA bytes to `endpoint` via
   * binary HTTP `POST`, and return metadata with an empty `pixels` string.
   */
  drawToEndpoint?(
    call: IAutoMovieDrawCall,
    endpoint: string,
    deep?: "srgb" | "pq" | "hlg",
  ): Promise<IAutoMovieDrawResult>;

  /**
   * Measure the forward optical flow from `call.seconds` to `call.next`
   * through the subject's own camera, in turn with the draw calls. Given a
   * loopback `endpoint`, its bytes go there by binary `POST` and the result's
   * `pixels` is empty.
   */
  flow(
    call: IAutoMovieDrawFlowCall,
    endpoint?: string,
  ): Promise<IAutoMovieDrawFlowResult>;

  /**
   * Measure the nearest and the farthest surface the film picture at
   * `call.seconds` shows, in turn with the draw calls.
   */
  depth?(call: IAutoMovieDrawDepthCall): Promise<IAutoMovieDrawDepthResult>;

  /**
   * Choose the frames that show the subject's movement on the film picture, in
   * turn with the draw calls. Nothing is drawn.
   */
  movement?(
    call: IAutoMovieDrawMovementCall,
  ): Promise<IAutoMovieDrawMovementResult>;
}
