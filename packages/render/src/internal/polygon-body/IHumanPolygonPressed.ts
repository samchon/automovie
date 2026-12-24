/** The part of a figure that a pose compresses. */
export interface IHumanPolygonPressed {
  /** Its bone. */
  readonly bone: string;

  /** Its depth at rest, metres, the most it can be pressed. */
  readonly depth: number;
}
