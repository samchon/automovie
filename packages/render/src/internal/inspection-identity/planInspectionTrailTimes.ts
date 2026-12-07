import type { IAutoMoviePlanInspectionTrailTimesProps } from "@automovie/interface";

import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "../diagnostic-overlays/MAXIMUM_INSPECTION_TRAIL_SAMPLES";

/**
 * Plan the drawn second and surrounding trail sample seconds in time order.
 * The request's positive finite reach and ticks per second are clipped to the
 * subject's finite running interval. A clipped request above 1,201 samples
 * rejects before any scene placement.
 */
export function planInspectionTrailTimes(
  props: IAutoMoviePlanInspectionTrailTimesProps,
): number[] {
  const reach: number = props.request.reach;
  const ticks: number = props.request.ticks;
  if (props.durationSeconds <= 0)
    throw new Error(
      `Trail running time ${props.durationSeconds} is not a positive number of seconds`,
    );
  if (props.seconds < 0 || props.seconds > props.durationSeconds)
    throw new Error(
      `Trail second ${props.seconds} is outside the subject's ${props.durationSeconds} seconds`,
    );
  if (reach <= 0 || ticks <= 0)
    throw new Error(
      `Trail reach ${reach} and ticks ${ticks} are not positive numbers`,
    );

  // Offsets are whole tick counts; the small allowance keeps a reach that is an exact multiple of the interval.
  const before: number = Math.floor(
    Math.min(reach, props.seconds) * ticks + 1e-9,
  );
  const after: number = Math.floor(
    Math.min(reach, props.durationSeconds - props.seconds) * ticks + 1e-9,
  );
  if (before + after + 1 > MAXIMUM_INSPECTION_TRAIL_SAMPLES)
    throw new Error(
      `A trail can request at most ${MAXIMUM_INSPECTION_TRAIL_SAMPLES} samples`,
    );
  const times: number[] = [];
  for (let k: number = -before; k <= after; k++) {
    const time: number = k === 0 ? props.seconds : props.seconds + k / ticks;
    if (time >= 0 && time <= props.durationSeconds) times.push(time);
  }
  return times;
}
