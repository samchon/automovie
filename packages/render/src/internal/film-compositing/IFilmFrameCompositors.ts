import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * The caller-owned compositors a beauty frame mixes in.
 */
export interface IFilmFrameCompositors {
  /**
   * The compositor of a fade toward black or transparency.
   */
  fade: IDisplayCompositor;

  /**
   * The compositor of a dissolve between two layers.
   */
  dissolve: IDisplayCompositor;
}
