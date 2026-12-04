import { WALK_REACH_TWIST } from "../../../compose/locomotion/WALK_REACH_TWIST";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanLungePivotSchedule } from "./IHumanLungePivotSchedule";
import type { IHumanLungePivotStep } from "./IHumanLungePivotStep";
import { HUMAN_LUNGE_PIVOT_TRIGGER } from "./HUMAN_LUNGE_PIVOT_TRIGGER";
import type { IHumanLungePivotFoot } from "./IHumanLungePivotFoot";
import { prepareHumanLungePivotFoot } from "./prepareHumanLungePivotFoot";

/*
 * Plan the steps that follow a bearing.
 * Parameter bearing: The bearing at seconds since the action's start, degrees,
 * continuous (unwrapped).
 * Parameter duration: The action's length.
 * Parameter heading: The feet's heading at the start, degrees.
 * Parameter swing: Seconds one foot's swing takes.
 * Parameter dt: The scan's step, seconds, at most half a swing.
 * Returns: The schedule.
 * When the bearing runs more than the hip's twist from
 * the feet.
 */
export function humanLungePivotPlan(
  bearing: (t: number) => number,
  duration: number,
  heading: number,
  swing: number,
  dt: number,
): IHumanLungePivotSchedule {
  const steps: IHumanLungePivotStep[] = [];
  let feet: number = heading;
  for (let t: number = 0; t <= duration; ) {
    const now: number = bearing(t);
    const lag: number = now - feet;
    if (Math.abs(lag) > WALK_REACH_TWIST)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "on",
        value: lag,
        feasible: {
          kind: "range",
          minimum: -WALK_REACH_TWIST,
          maximum: WALK_REACH_TWIST,
          unit: "deg",
        },
        reason: `the horse's bearing runs ${lag} degrees from the handler's feet at ${t} s, more than the hip turns`,
        fix: "Lunge the horse on a wider circle or at a slower gait, so its bearing turns no faster than pivot steps follow.",
      });
    if (Math.abs(lag) >= HUMAN_LUNGE_PIVOT_TRIGGER && t + 2 * swing <= duration) {
      const to: number = bearing(t + 2 * swing) + Math.sign(lag) * HUMAN_LUNGE_PIVOT_TRIGGER;
      steps.push({
        start: t,
        lead: lag > 0 ? "left" : "right",
        from: feet,
        to,
      });
      // The step's own swings are scanned for the twist too.
      const schedule: IHumanLungePivotSchedule = { steps, swing, heading };
      const left: (t: number) => IHumanLungePivotFoot = prepareHumanLungePivotFoot(schedule, "left");
      const right: (t: number) => IHumanLungePivotFoot = prepareHumanLungePivotFoot(schedule, "right");
      for (let u: number = t + dt; u < t + 2 * swing; u += dt) {
        const during: number =
          bearing(u) - (left(u).heading + right(u).heading) / 2;
        if (Math.abs(during) > WALK_REACH_TWIST)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "on",
            value: during,
            feasible: {
              kind: "range",
              minimum: -WALK_REACH_TWIST,
              maximum: WALK_REACH_TWIST,
              unit: "deg",
            },
            reason: `the horse's bearing runs ${during} degrees from the handler's stepping feet at ${u} s, more than the hip turns`,
            fix: "Lunge the horse on a wider circle or at a slower gait, so its bearing turns no faster than pivot steps follow.",
          });
      }
      feet = to;
      t += 2 * swing;
      continue;
    }
    if (t === duration) break;
    t = Math.min(duration, t + dt);
  }
  return { steps, swing, heading };
}
