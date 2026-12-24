import type { ILoosePressed } from "./ILoosePressed";

/** One point at which two solids are near or overlap. */
export interface ILooseContact extends ILoosePressed {
  /**
   * What makes the point: a corner, or an edge over an edge. It stays the same while both
   * slide, so what holds there is found again. -1 for the deepest point of both. A point of a
   * measured layer has its place in the list, which says nothing about where it was before.
   */
  readonly id: number;

  /** Its part of the area on which both press each other. 1 without a measured layer, whose area is 0. */
  readonly part: number;
}
