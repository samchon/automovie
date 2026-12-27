import type { IAutoMoviePlanInspectionTrailTimesProps } from "@automovie/interface";

import { QUOTIENT_SLACK } from "../diagnostic-overlays/QUOTIENT_SLACK";

/**
 * Plan the drawn second and the surrounding trail sample seconds in time order.
 * The samples lie on whole ticks of the subject's clock, so neighbouring drawn
 * seconds share them. The request's positive finite reach and ticks per second
 * are clipped to the subject's finite running interval. A request for more
 * samples than one array holds rejects before any scene placement.
 */
export function planInspectionTrailTimes(
  props: IAutoMoviePlanInspectionTrailTimesProps,
): number[] {
  const { seconds, durationSeconds: duration }: IAutoMoviePlanInspectionTrailTimesProps = props;
  const { reach, ticks }: IAutoMoviePlanInspectionTrailTimesProps["request"] = props.request;
  if (duration <= 0)
    throw new Error(
      `Trail running time ${duration} is not a positive number of seconds`,
    );
  if (seconds < 0 || seconds > duration)
    throw new Error(
      `Trail second ${seconds} is outside the subject's ${duration} seconds`,
    );
  if (reach <= 0 || ticks <= 0)
    throw new Error(
      `Trail reach ${reach} and ticks ${ticks} are not positive numbers`,
    );

  // The small allowance keeps an end that lies on a tick.
  const first: number = Math.max(
    0,
    Math.ceil((seconds - reach) * ticks - QUOTIENT_SLACK),
  );
  const last: number = Math.floor(
    Math.min(duration, seconds + reach) * ticks + QUOTIENT_SLACK,
  );
  if (last - first + 2 > MOST)
    throw new RangeError(
      `Trail reach ${reach} at ${ticks} ticks per second asks for ${last - first + 1} samples; an array holds ${MOST}`,
    );
  const times: number[] = [];
  // The drawn second stands for the tick that it lies on.
  const drawn: number = seconds * ticks;
  let placed: boolean = false;
  for (let tick: number = first; tick <= last; tick++) {
    if (!placed && tick >= drawn - QUOTIENT_SLACK) {
      placed = true;
      times.push(seconds);
      if (tick <= drawn + QUOTIENT_SLACK) continue;
    }
    times.push(Math.min(tick / ticks, duration));
  }
  if (!placed) times.push(seconds);
  return times;
}

/** The most elements that an array holds. */
const MOST: number = 4_294_967_295;
