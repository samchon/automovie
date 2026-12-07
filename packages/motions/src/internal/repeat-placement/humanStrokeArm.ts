import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IHumanStrokeArm } from "./IHumanStrokeArm";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";
import type { IHumanStrokeStroked } from "./IHumanStrokeStroked";
import type { IStrokeRead } from "./IStrokeRead";
import { humanStrokeClock } from "./humanStrokeClock";
import { humanStrokeDecisive } from "./humanStrokeDecisive";
import { humanStrokeShared } from "./humanStrokeShared";
import { humanStrokeStops } from "./humanStrokeStops";
import { prepareStrokeRead } from "./prepareStrokeRead";

/**
 * An arm's stroke as one trajectory hold. Refuses with `parameter` (axis
 * `effector`) for a pivot, slide, twist or aim with no point to stroke, and
 * as the clock refuses.
 */
export function humanStrokeArm(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanStrokeArm,
): IHumanStrokeStroked & { stops: readonly number[] } {
  const timing: IHumanStrokeClock =
    props.stroke.type === "meeting" ||
    (props.stroke.type === "aim" &&
      props.stroke.mode === "centered" &&
      !props.stroke.vary)
      ? humanStrokeShared(props)
      : humanStrokeClock(context, props);
  const { read, uses, rests }: IStrokeRead = prepareStrokeRead(
    context,
    props,
    timing,
  );
  const events: IHumanStrokeStroked["events"] =
    props.events === undefined
      ? []
      : humanStrokeDecisive(props.stroke, timing).map(
          (time: number, n: number) => ({
            name: `${props.events}${n + 1}`,
            time,
          }),
        );
  return {
    hold: { start: props.start, end: props.end, read },
    clock: timing,
    stops: humanStrokeStops(timing, rests),
    events,
    variations: timing.variations,
    uses,
  };
}
