import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IGlideClock } from "./IGlideClock";
import type { IGlidePhases } from "./IGlidePhases";
import type { IGlideSample } from "./IGlideSample";
import type { IGlideTrajectory } from "./IGlideTrajectory";

/**
 * Admit a cabin transfer's push, coast and brake and prepare its travel.
 *
 * @throws {AutoMovieMotionHumanRefusal} When a phase rounds to no duration.
 */
export function spacecraftGlideClock(
  props: IGlidePhases,
): IGlideClock {
  const { ramp, coast } = props;
  const catchAt: number = ramp + coast;
  const end: number = catchAt + ramp;
  // Each phase must stay nonempty after the sums round.
  if (ramp <= 0 || catchAt <= ramp || end <= catchAt)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "clock",
      value: { ramp, coast },
      reason: "the push, coast and brake require positive durations",
      fix: "give ramp and coast in positive seconds",
    });

  return {
    catchAt,
    end,
    prepare: (distance: number): IGlideTrajectory => {
      const speed: number = distance / catchAt;
      const rampDistance: number = 0.5 * speed * ramp;
      return {
        rampDistance,
        sample: (t: number): IGlideSample => {
          const time: number = Math.max(0, Math.min(end, t));
          const ratio: number = Math.max(
            0,
            Math.min(1, (time - ramp) / coast),
          );
          const travel: number =
            time < ramp
              ? rampDistance * (time / ramp) ** 2
              : time >= catchAt
                ? distance - rampDistance * ((end - time) / ramp) ** 2
                : rampDistance + speed * (time - ramp);
          return {
            time,
            ratio,
            travel,
            open: 16 * ratio ** 2 * (1 - ratio) ** 2,
          };
        },
      };
    },
  };
}
