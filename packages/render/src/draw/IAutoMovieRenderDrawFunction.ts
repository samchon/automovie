import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawCall,
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawDepthResult,
  IAutoMovieDrawDescription,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawFlowResult,
  IAutoMovieDrawResult,
} from "@automovie/interface";

/**
 * The draw-only function a page installs under `AutoMovieRenderDrawGlobals.names().draw`,
 * which every host calls to get pictures: describe the subject, hand it the
 * film's dialogue mouths when it has a sound list, then draw one call at a
 * time.
 *
 * `AutoMovieRenderDraw.installAutoMovieDraw` provides it; `AutoMovieRenderDrawSession` calls it from Node
 * through the browser driver. `draw` and `drawToEndpoint` calls may overlap:
 * they share one scene and one renderer, so the page draws them one at a time
 * in call order and lets the next one place while a picture is read back.
 * `speak` is not queued, so call it while no draw is pending.
 */
export interface IAutoMovieRenderDrawFunction {
  /** Create the injected subject if it is not yet, and describe it. */
  describe(): Promise<IAutoMovieDrawDescription>;

  /**
   * Hand the subject the film's dialogue mouths over `track`, replacing any
   * handed before; every later draw reports the mouths the subject read. A
   * subject without `speak` takes none, and its draws report none.
   */
  speak(track: IAutoMovieDialogueMouthTrack): Promise<void>;

  /** Draw one picture. */
  draw(call: IAutoMovieDrawCall): Promise<IAutoMovieDrawResult>;

  /**
   * Draw one picture, upload its raw top-down RGBA bytes to `endpoint` via
   * binary HTTP `POST`, and return metadata with an empty `pixels` string.
   */
  drawToEndpoint?(
    call: IAutoMovieDrawCall,
    endpoint: string,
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
}
