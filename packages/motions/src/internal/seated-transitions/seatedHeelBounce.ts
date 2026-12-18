import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSeatedHeelBounce,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { SEATED_HEEL_BOUNCE } from "./SEATED_HEEL_BOUNCE";

/** Bounce the heel for the stated beats at the stated cadence. */
export function seatedHeelBounce(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSeatedHeelBounce>,
): ReturnType<typeof SEATED_HEEL_BOUNCE> {
  const {
    side,
    count,
    cadence,
    amplitude,
  }: IAutoMovieMotionHumanSeatedHeelBounce = context.params;
  return SEATED_HEEL_BOUNCE(context, {
    timing: {
      phases: [
        {
          name: "bounce",
          length: {
            type: "paced",
            amount: count,
            pace: { amount: cadence, seconds: 1 },
          },
          fixed: true,
          event: false,
        },
      ],
    },
    operands: [
      AutoMovieMotionHumanFoot.bounce<"start" | "end">({
        side,
        count,
        angle: amplitude,
        start: "start",
        end: "end",
      }),
    ],
  });
}
