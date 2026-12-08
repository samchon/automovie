/**
 * A joint's two segments by their places, -1 for one the profile has not.
 */
export interface ILink {
  /** The segment above it. */
  parent: number;

  /** The segment below it. */
  child: number;
}
