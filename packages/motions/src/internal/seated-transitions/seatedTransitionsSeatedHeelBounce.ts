import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSeatedHeelBounce,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import { HEEL_BOUNCE_CUTS } from "./HEEL_BOUNCE_CUTS";

/**
 * Raise and return the heel for a stated number of beats while seated.
 */
export function seatedTransitionsSeatedHeelBounce(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSeatedHeelBounce>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { side, count, cadence, amplitude }: IAutoMovieMotionHumanSeatedHeelBounce =
    context.params;
  const duration: number = AutoMovieMotionHumanFoot.bounceDuration({
    count,
    rate: cadence,
  });
  const entered: IAutoMovieMotionHumanBase = AutoMovieMotionHumanEntry.base(
    context,
    ["seated"],
  );
  AutoMovieMotionHumanEntry.planted(context);
  const stationary = AutoMovieMotionHumanBase.requireStationarySeatAndFeet(context, {
    duration,
    reason: "the heel bounce needs a stationary chair and two stationary foot supports",
    fix: "finish sitting with both feet flat before bouncing a heel",
  });
  if (!stationary.success) return stationary;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "bounce", length: duration, fixed: true, event: false }],
  });
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: {
      ...AutoMovieMotionHumanBase.entered(context, { phases }),
      ends: entered,
    },
    parts: [
      AutoMovieMotionHumanFoot.bounce(context, {
        phases,
        side,
        count,
        angle: amplitude,
        start: "start",
        end: "end",
      }),
    ],
    family: "seatedHeelBounce",
    decisive: "heelDown",
    interrupts: HEEL_BOUNCE_CUTS,
  });
  return { success: true, value };
}
