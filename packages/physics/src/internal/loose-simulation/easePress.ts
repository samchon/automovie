/** What a touch does while it is pressed in or let go. */
interface IEased {
  /** Newtons, never below 0. */
  readonly press: number;

  /** Rise of them for each metre of depth at the end of the step. */
  readonly climb: number;
}

/**
 * Add to the push of a touch what the speed of its compression asks for.
 *
 * With `f` as the push at rest, `d` as the depth and `t` as the time in which a compression runs
 * out, the push is `f (1 + t d' / d)`. Of a push that grows evenly this is a spring beside a
 * damper. Of any other one the depth left alone falls by the factor e in that time too, and the
 * push has no jump where the slope of `f` has one.
 *
 * @param force Newtons at rest.
 * @param rise Rise of them for each metre.
 * @param depth Metres, above 0.
 * @param rate Metres for each second by which the depth grows.
 * @param late Seconds in which it runs out.
 * @param reach Seconds that turn a way of this step into a speed.
 * @reference Drake a09e1934c7ef (BSD-3-Clause), multibody/plant/hydroelastic_traction_calculator.cc,
 *   `CalcTractionAtQHelper`: the pressure times one more a share of the speed, and never below 0.
 *   There the share is the same at every depth. Here it falls with the depth, so that an even
 *   spring gets an even damper; https://github.com/RobotLocomotion/drake
 */
export function easePress(force: number, rise: number, depth: number, rate: number, late: number, reach: number): IEased {
  const share: number = 1 + (late * rate) / depth;
  if (share <= 0) return { press: 0, climb: 0 };
  return { press: share * force, climb: share * rise + force * late * (1 / (reach * depth) - rate / (depth * depth)) };
}
