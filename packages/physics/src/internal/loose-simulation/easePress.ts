/**
 * Add to the push of a touch what the speed of its compression asks for.
 *
 * With `f` as the push at rest, `d` as the depth and `t` as the time in which a compression runs
 * out, the push is `f (1 + t d' / d)`. Of a push that grows evenly this is a spring beside a
 * damper. Of any other one the depth left alone falls by the factor e in that time too, and the
 * push has no jump where the slope of `f` has one.
 *
 * Only what is pressed in counts as compression. Where both came together within the step, the way
 * to the surface is none, so the rate is at most the whole depth over the step. Else the push would
 * jump from nothing to a finite one at the depth 0, and a step that ends near the surface would
 * have no solution: with the push it ends before the surface, and without it behind.
 *
 * @param force Newtons at rest.
 * @param rise Rise of them for each metre.
 * @param depth Metres, above 0.
 * @param rate Metres for each second by which both come nearer.
 * @param late Seconds in which it runs out.
 * @param reach Seconds that turn a way of this step into a speed.
 * @reference Drake a09e1934c7ef (BSD-3-Clause), multibody/plant/hydroelastic_traction_calculator.cc,
 *   `CalcTractionAtQHelper`: the pressure times one more a share of the speed, and never below 0.
 *   There the share is the same at every depth. Here it falls with the depth, so that an even
 *   spring gets an even damper; https://github.com/RobotLocomotion/drake
 */
export function easePress(
  force: number,
  rise: number,
  depth: number,
  rate: number,
  late: number,
  reach: number,
): IEased {
  if (rate * reach >= depth)
    return { press: (1 + late / reach) * force, climb: (1 + late / reach) * rise, deepen: (1 + late / reach) * rise };
  const share: number = 1 + (late * rate) / depth;
  if (share <= 0) return { press: 0, climb: 0, deepen: 0 };
  const deepen: number = share * rise - (force * late * rate) / (depth * depth);
  return {
    press: share * force,
    climb: deepen + (force * late) / (reach * depth),
    deepen,
  };
}

/** What a touch does while it is pressed in or let go. */
interface IEased {
  /** Newtons, never below 0. */
  readonly press: number;

  /** Rise of them for each metre by which both come nearer in the step, which changes the depth and its rate. */
  readonly climb: number;

  /** Rise of them for each metre of depth alone, at the same rate. */
  readonly deepen: number;
}
