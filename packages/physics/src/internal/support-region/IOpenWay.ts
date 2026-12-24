/** A level unit direction in which a region has no end. */
export interface IOpenWay {
  readonly x: number;
  readonly z: number;

  /**
   * Whether the region bends towards this rim of its opening without an end. No
   * side runs along such a rim, but every side that leans in from it is finite.
   */
  readonly curved: boolean;
}
