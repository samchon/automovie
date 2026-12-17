import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { prepareReadHumanGrips } from "../../human-contact-windows/prepareReadHumanGrips";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IClock as IPlaceHumanSimulationCollidersClock } from "../place-human-simulation-colliders/IClock";

/**
 * Whether a simulated performer grips or wears the prop at some instant of the
 * window.
 */
export function carried(
  state: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  subjects: readonly string[],
  clock: IPlaceHumanSimulationCollidersClock,
): boolean {
  if (prop.worn !== undefined && subjects.includes(prop.worn.subject))
    return true;
  const { start }: IPlaceHumanSimulationCollidersClock = clock;
  const end: number = start + clock.count / clock.rate;
  return prepareReadHumanGrips(state, prop.subject)().some(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
      subjects.includes(grip.subject) && grip.start <= end && start <= grip.end,
  );
}
