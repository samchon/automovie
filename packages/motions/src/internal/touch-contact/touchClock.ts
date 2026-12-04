import { measureHumanTouchReachDuration } from "./measureHumanTouchReachDuration";
import type { IAutoMovieMotionClock, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_TOUCH_FORM_FORMS } from "../../compose/internal/HUMAN_TOUCH_FORM_FORMS";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareHumanTouchEffectorPoint } from "../../compose/internal/prepareHumanTouchEffectorPoint";
import { prepareHumanTouchFormPeriod } from "../../compose/internal/prepareHumanTouchFormPeriod";
import type { IHumanTouchClockPreparation } from "./IHumanTouchClockPreparation";
import { prepareHumanTouchClockPhrase } from "./prepareHumanTouchClockPhrase";

/**
 * A touch's clock (`touch`): the reach takes the free-space transport time of
 * the farther hand's distance to its region at the entry, and at least as long
 * as the arms need to keep within the audit's travel bound (`touchReach`); the
 * stroke repeats `count` times at the form's period (or a given repetition's),
 * holds, and returns in the reach's time, the manner scaling the whole.
 * Parameter prepared: The touch's prepared values.
 * Returns: The clock.
 */
export function touchClock(
  prepared: IHumanTouchClockPreparation,
): IAutoMovieMotionClock {
  const {
    context,
    bones,
    hands,
    region,
    effector,
    attempt,
    reached,
    laid,
    kind,
    count,
    hold,
    repeated,
  }: IHumanTouchClockPreparation = prepared;
  const body = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;

  // The reach's length: the farther hand's distance to its region at the entry.
  let far: number = 0;
  for (const [side, target] of hands) {
    const at: IAutoMovieVector3 = region(target)(entry, 0).point;
    const from: IAutoMovieVector3 = prepareHumanTouchEffectorPoint(
      body,
      side,
      effector,
    )(bones);
    far = Math.max(
      far,
      Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z),
    );
  }
  // At least as long as the arms need to keep within the audit's travel bound.
  const reach: number = Math.max(
    attempt?.reach ?? 0,
    humanTimingTransport(far),
    measureHumanTouchReachDuration(
      body,
      context.entry.pose,
      reached,
      hands,
      effector,
      region,
      laid,
    ),
  );
  const repetition: number =
    repeated ??
    prepareHumanTouchFormPeriod(body, kind)(
      humanTimingSeconds(HUMAN_TOUCH_FORM_FORMS[kind].period),
    );
  return prepareHumanTouchClockPhrase(context, {
    reach,
    stroke: count * repetition,
    hold,
    manner: context.params.manner,
  });
}
