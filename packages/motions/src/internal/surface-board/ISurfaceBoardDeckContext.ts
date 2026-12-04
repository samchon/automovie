import type { ISurfaceBoardPropRead } from "./ISurfaceBoardPropRead";

/**
 * What a deck is read from: the action's start and the board's reader.
 */
export interface ISurfaceBoardDeckContext {
  /**
   * The action's start, film seconds.
   */
  offset: number;

  /**
   * The board's affordances and its frame at a film second.
   */
  prop(subject: string): ISurfaceBoardPropRead;
}
