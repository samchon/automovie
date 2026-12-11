import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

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
): IAutoMovieResult<IHumanStrokeStroked, IAutoMovieMotionError, null> {
  const clock: IAutoMovieResult<IHumanStrokeClock, IAutoMovieMotionError, null> = readHumanValidation(context, (): IHumanStrokeClock =>
    props.stroke.type === "meeting" ||
    (props.stroke.type === "aim" && props.stroke.mode === "centered" && !props.stroke.vary)
      ? humanStrokeShared(props)
      : humanStrokeClock(context, props),
    props.start,
  );
  if (!clock.success) return clock;
  const timing: IHumanStrokeClock = clock.value;
  const readStage: IAutoMovieResult<ReturnType<typeof prepareStrokeRead>, IAutoMovieMotionError, null> = readHumanValidation(context, (): ReturnType<typeof prepareStrokeRead> =>
    prepareStrokeRead(context, props, timing), props.start);
  if (!readStage.success) return readStage;
  const stroke: ReturnType<typeof prepareStrokeRead> = readStage.value;
  if (!stroke.success) return stroke;
  const { read, uses, rests }: IStrokeRead = stroke.value;
  const events: IHumanStrokeStroked["events"] =
    props.events === undefined
      ? []
      : humanStrokeDecisive(props.stroke, timing).map(
          (time: number, n: number) => ({
            name: `${props.events}${n + 1}`,
            time,
          }),
        );
  return { success: true, value: {
    hold: { start: props.start, end: props.end, read },
    clock: timing,
    stops: humanStrokeStops(timing, rests),
    events,
    variations: timing.variations,
    uses,
  } };
}
