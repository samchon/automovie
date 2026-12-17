import type { IFlowDepthTarget } from "../optical-flow/IFlowDepthTarget";
import type { IFlowFrame } from "../optical-flow/IFlowFrame";

/**
 * A draw page's forward-flow state: the depth target and the last second it
 * read, which the next flow call starts from when it asks for that second.
 */
export interface IDrawFlow extends IFlowDepthTarget {
  /** The last second read at its raster, or undefined. */
  kept: IDrawFlow.IKept | undefined;
}

export namespace IDrawFlow {
  /** One second read for forward flow. */
  export interface IKept {
    /** The second, in the subject's time. */
    readonly seconds: number;

    /** What the second shows. */
    readonly frame: IFlowFrame;
  }
}
