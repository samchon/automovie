import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import { integrateMotionTrajectoryDynamics } from "../motion-trajectory/integration/integrateMotionTrajectoryDynamics";
import type { IBedSpringLoad } from "./IBedSpringLoad";
import type { IBedState } from "./IBedState";
import type { IBedStroke } from "./IBedStroke";
import type { ILegProfile } from "./ILegProfile";

/**
 * Prepare the leg stroke that carries a mass on a stiffening bed from one state
 * of the bed to another.
 *
 * The bed pushes on the feet, and the feet on the mass, so with the bed at
 * depth `x` and the legs shortened by `c` the mass centre obeys
 * `x'' + c'' = g - (K1 x + K3 x³) / m`. The crouch follows a given profile. Its
 * size and the duration are the two unknowns that meet the depth and the speed
 * at the end. Newton's method finds them on the exact sensitivities, integrated
 * with the motion.
 *
 * A stroke run backwards also obeys the law, as the bed loses nothing: the
 * stroke from standing to a take-off, reversed, absorbs a landing of the same
 * speed.
 *
 * @param from The bed's depth, and the speed at which straight legs would touch
 *   it. Legs that arrive bent touch later, so the mass falls on by that much.
 * @param start The crouch and duration from which the search begins.
 * @returns The stroke, or null when no stroke joins the two states from there.
 */
export function prepareBedStroke(
  { mass, linear, cubic }: IBedSpringLoad,
  from: IBedState,
  to: IBedState,
  legs: ILegProfile,
  start: Pick<IBedStroke, "crouch" | "duration">,
): IBedStroke | null {
  const bent: number = legs.value(0);
  // The clock runs from 0 to 1. The state is the depth and its rate, then
  // their derivatives by the crouch and by the duration.
  function run(crouch: number, duration: number) {
    const square: number = duration * duration;
    const speed: number = bent === 0
      ? from.speed
      : Math.sqrt(
          from.speed * from.speed + 2 * Gravity.STANDARD * bent * crouch,
        );
    const solved = integrateMotionTrajectoryDynamics({
      start: 0,
      end: 1,
      x0: [
        from.depth,
        duration * speed,
        0,
        bent === 0 ? 0 : (duration * Gravity.STANDARD * bent) / speed,
        0,
        speed,
      ],
      tolerance: { relative: 1e-9, absolute: 1e-9 },
      f(share, [x, u, xc, uc, xd, ud]) {
        const pull: number = Gravity.STANDARD - (x! * (linear + cubic * x! * x!)) / mass;
        const stiffness: number = (square * (linear + 3 * cubic * x! * x!)) / mass;
        const bend: number = legs.acceleration(share);
        return {
          dx: [
            u!,
            square * pull - crouch * bend,
            uc!,
            -bend - stiffness * xc!,
            ud!,
            2 * duration * pull - stiffness * xd!,
          ],
        };
      },
    });
    if (!solved.success) return null;
    const [x, u, xc, uc, xd, ud] = solved.value.at(1).x;
    const depth: number = x! - to.depth;
    const rate: number = u! - duration * to.speed;
    const slope: number = ud! - to.speed;
    return {
      crouch,
      duration,
      motion: solved.value,
      miss: Math.hypot(depth, rate),
      step(): [crouch: number, duration: number] {
        const whole: number = xc! * slope - xd! * uc!;
        return [
          (xd! * rate - slope * depth) / whole,
          (uc! * depth - xc! * rate) / whole,
        ];
      },
    };
  }

  let trial: ReturnType<typeof run> = run(start.crouch, start.duration);
  // A tenth of a micrometre at the end of the stroke.
  while (trial && trial.miss > 1e-7) {
    const [crouch, duration] = trial.step();
    let next: ReturnType<typeof run> = null;
    for (
      let share: number = 1;
      share > 1e-3 && !(next &&
      next.miss < trial.miss);
      share /= 2
    )
      next = trial.duration + share * duration > 0
        ? run(trial.crouch + share * crouch, trial.duration + share * duration) : null;
    if (!next || next.miss >= trial.miss) return null;
    trial = next;
  }
  if (!trial) return null;

  const { crouch, duration, motion } = trial;
  return {
    crouch,
    duration,
    at(second) {
      const share: number = Math.min(1, Math.max(0, second / duration));
      const [depth, rate] = motion.at(share).x;
      return {
        bed: { depth: depth!, speed: rate! / duration },
        crouch: crouch * legs.value(share),
        speed: (crouch * legs.rate(share)) / duration,
      };
    },
  };
}
