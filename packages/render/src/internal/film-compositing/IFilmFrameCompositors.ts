import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * The caller-owned compositors a beauty frame mixes in.
 */
export interface IFilmFrameCompositors {
  /**
   * The compositor of one picture and plain colours, such as a fade.
   */
  fade: IDisplayCompositor;

  /**
   * The compositor of two pictures or more, such as a dissolve.
   */
  dissolve: IDisplayCompositor;
}
