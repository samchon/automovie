/**
 * How points go by the law over a part of a step, from the state at its begin. One entry for each point of the request, or three.
 *
 * The way of a point needs that of the next one toward what holds it, so it is filled from there outwards.
 */
export interface ILagPaths {
  /** Metres at the begin. */
  readonly places: Float64Array;

  /** Metres per second at the begin. */
  readonly speeds: Float64Array;

  /** Metres per second squared at the begin. */
  readonly gains: Float64Array;

  /** Greatest rate at which these change, metres per second cubed, beside what `noises` tells. */
  readonly jerks: Float64Array;

  /** Greatest size of what may be added to them at any second, metres per second squared. */
  readonly noises: Float64Array;

  /** Metres by which the place at the end that was computed can miss that way. */
  readonly ends: Float64Array;

  /** Metres per second by which the speed there can. */
  readonly leaves: Float64Array;

  /** Greatest radians per second at which the line from the next point turns. */
  readonly turns: Float64Array;

  /** Greatest size of the pull that holds the distance from that one, metres per second squared. */
  readonly pulls: Float64Array;

  /** Greatest size of the pull that would take it along with that one if its line did not turn, metres per second squared. */
  readonly needs: Float64Array;

  /** Greatest metres from the place where it would hang. */
  readonly offs: Float64Array;

  /** Greatest metres per second beside the speed of that place. */
  readonly slips: Float64Array;

  /** Metres per second along the line that the distance takes away at the begin. */
  readonly jumps: Float64Array;

  /** Metres by which the distance is another one at the begin. */
  readonly outs: Float64Array;
}
