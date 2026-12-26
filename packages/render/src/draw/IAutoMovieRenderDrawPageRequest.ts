import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawMovementCall,
} from "@automovie/interface";

import type { AutoMovieRenderDrawGlobals } from "./AutoMovieRenderDrawGlobals";

/**
 * One request a draw session hands the page's installed draw function, named by
 * `kind` so the page's task and a recording double each read the request it is
 * without inspecting its shape. `name` is the global the draw function is
 * installed under.
 */
export type IAutoMovieRenderDrawPageRequest =
  | IAutoMovieRenderDrawPageRequest.IDescribe
  | IAutoMovieRenderDrawPageRequest.IDraw
  | IAutoMovieRenderDrawPageRequest.IFlow
  | IAutoMovieRenderDrawPageRequest.IDepth
  | IAutoMovieRenderDrawPageRequest.IMovement;

/** The describe, draw, flow, depth and movement requests. */
export namespace IAutoMovieRenderDrawPageRequest {
  /** Describe the page's subject and renderer. */
  export interface IDescribe {
    /** The request's kind. */
    kind: "describe";

    /** The draw function's global name. */
    name: AutoMovieRenderDrawGlobals.INames["draw"];
  }

  /** Draw one call. */
  export interface IDraw {
    /** The request's kind. */
    kind: "draw";

    /** The draw function's global name. */
    name: AutoMovieRenderDrawGlobals.INames["draw"];

    /** The call to draw. */
    call: IAutoMovieDrawCall;

    /**
     * Optional loopback binary upload URL for raw top-down RGBA pixels. When
     * supplied and supported by the page, avoids Base64-over-CDP transfer.
     */
    endpoint?: string;

    /**
     * When set, draw into a half-float target and return top-down 16-bit RGBA
     * (`rgba64le`, 8 bytes per pixel) in the stated transfer encoding.
     */
    deep?: "srgb" | "pq" | "hlg";
  }

  /** Measure the visible depth of one second. */
  export interface IDepth {
    /** The request's kind. */
    kind: "depth";

    /** The draw function's global name. */
    name: AutoMovieRenderDrawGlobals.INames["draw"];

    /** The second to measure. */
    call: IAutoMovieDrawDepthCall;
  }

  /** Choose frames by their movement. */
  export interface IMovement {
    /** The request's kind. */
    kind: "movement";

    /** The draw function's global name. */
    name: AutoMovieRenderDrawGlobals.INames["draw"];

    /** The frames to judge. */
    call: IAutoMovieDrawMovementCall;
  }

  /** Measure one forward flow. */
  export interface IFlow {
    /** The request's kind. */
    kind: "flow";

    /** The draw function's global name. */
    name: AutoMovieRenderDrawGlobals.INames["draw"];

    /** The flow to measure. */
    call: IAutoMovieDrawFlowCall;

    /**
     * Optional loopback binary upload URL for the flow's bytes, used in
     * place of Base64 over the driver.
     */
    endpoint?: string;
  }
}
