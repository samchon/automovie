/*
 * The largest upper bound a configuration reading establishes on its pairs'
 * excess, by the arm's segment that carries the pair's moving side, the margin
 * conservative advancement certifies nearby states from
 * (`HumanArmMotionBound`). A pair
 * reader (`HumanArmTrajectoryPairs.deepest`, `HumanArmTrajectoryOverlap.crossing`
 * and `.embedded`) notes every bound it settles a probe or a corner by, read or
 * left unread: a screen's gap between bounding spheres (less, for a segment's
 * sphere about its probes, how far its shapes reach past it), a link pair's
 * certificate, a bounding sphere's or a hull box's bound, or an exact reading;
 * every allowance is no more than zero, so a gap bounds the excess by its
 * negative. A probe a branch-and-bound step skips is no deeper than a reading
 * already noted. An exact reading of a probe or a corner inside its shape notes
 * no bound (positive infinity): a penetration depth is read by iteration, and
 * no state is certified from it.
 */
export namespace HumanArmTrajectoryExcess {
  /*
   * The bounds noted, millimetres, by bucket (`bucket`, `CROSSING`); negative
   * infinity where none is noted.
   */
  export interface IExcess {
    /*
     * The largest bound noted in each bucket.
     */
    values: number[];
  }

  /*
   * The bucket of the two arms' pairs, whose both sides move.
   */
  export const CROSSING: number = 6;

  /*
   * A new accumulator.
   * Returns: The accumulator, noting nothing yet.
   */
  export function create(): IExcess {
    return { values: new Array<number>(CROSSING + 1).fill(-Infinity) };
  }

  /*
   * The bucket of one arm's pairs whose moving side one of its segments
   * carries: a probe of the segment, or one of its shapes a corner or a solid
   * is read against.
   * Parameter a: The arm, 0 or 1.
   * Parameter owner: The segment.
   * Returns: The bucket.
   */
  export function bucket(a: number, owner: "upper" | "lower" | "hand"): number {
    return 3 * a + (owner === "upper" ? 0 : owner === "lower" ? 1 : 2);
  }

  /*
   * Note one bound.
   * Parameter into: The accumulator, or undefined where the reading keeps none.
   * Parameter at: The bucket.
   * Parameter value: An upper bound on a pair's excess, millimetres.
   */
  export function note(
    into: IExcess | undefined,
    at: number,
    value: number,
  ): void {
    if (into !== undefined && value > into.values[at]!) into.values[at] = value;
  }

  /*
   * Note an exact reading: its excess while the probe or corner lies outside
   * the shape, no bound otherwise.
   * Parameter into: The accumulator, or undefined where the reading keeps none.
   * Parameter at: The bucket.
   * Parameter short: The exact excess, millimetres.
   * Parameter gap: The probe's or corner's distance from the shape's surface,
   * metres, negative inside.
   */
  export function exact(
    into: IExcess | undefined,
    at: number,
    short: number,
    gap: number,
  ): void {
    note(into, at, gap > 0 ? short : Infinity);
  }
}
