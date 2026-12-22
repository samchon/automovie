/** A mass on a bed that pushes back with `linear x + cubic x³` at depth `x`. */
export interface IBedSpringLoad {
  /**
   * Kilograms on the bed.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /**
   * Newtons per metre.
   *
   * @exclusiveMinimum 0
   */
  readonly linear: number;

  /**
   * Newtons per cubic metre.
   *
   * @minimum 0
   */
  readonly cubic: number;
}
