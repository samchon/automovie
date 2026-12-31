/**
 * How large a number or a vector is over a time, and how fast it can change there.
 *
 * It is the sum of a smooth part, whose rates are bounded, and of a rest, of which only the size is. A value that bends
 * where nobody can tell the second is such a sum.
 *
 * @reference Moore, Interval Analysis, 1966, chapter 11: the Taylor coefficients of a product, a quotient and a power
 *   follow from those of their parts.
 */
export interface IRates {
  /**
   * Greatest size of each Taylor coefficient of the smooth part at any second of the time: of the value itself, of its
   * rate, of half of its second rate, of a sixth of its third one and so on. An order that nobody knows is not there.
   */
  readonly terms: readonly number[];

  /** Greatest size of the rest. */
  readonly rest: number;
}
