/** How many draws a run keeps asked for beyond the one it writes. */
export interface IDrawAhead {
  /** The present number, at least one. */
  depth: number;

  /** Tell that one more drawn picture has been written. */
  finished: () => void;
}
