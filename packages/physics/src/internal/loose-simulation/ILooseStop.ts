/** Side of a solid from which a point came, as a plane in the axes of the solid. */
export interface ILooseStop {
  /** Unit direction out of the solid. */
  readonly normal: readonly [number, number, number];

  /** Metres along it from the origin of the solid at which the point has to stay at least. */
  readonly offset: number;
}
