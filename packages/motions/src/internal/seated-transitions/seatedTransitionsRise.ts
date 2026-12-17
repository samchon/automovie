import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { RISE_CUTS } from "./RISE_CUTS";
import type { SeatCue } from "./SeatCue";
import { compileSeatedRise } from "./compileSeatedRise";
import { seatPhases } from "./seatPhases";

/**
 * Rise from a stationary seat onto the grounded feet.
 */
export function seatedTransitionsRise(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSeatedTransitions.IRise>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { seatOff, standing, seconds, push }: AutoMovieMotionHumanSeatedTransitions.IRise = context.params;
  const clock: ReturnType<typeof seatPhases<"standing">> =
    seatPhases(context, seatOff, "standing", standing, seconds);
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<SeatCue<"standing">> = clock.value;
  return withContactWarnings(
    compileSeatedRise(context, {
      clocks: [phases],
      operands: [
        {
          type: "standUp",
          props: {
            times: { seatOff: "seatOff", standing: "standing" },
            ...(push === undefined ? {} : { push }),
          },
        },
      ],
      interrupts: RISE_CUTS,
    }),
    clock,
  );
}
