import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { SEATED_RISE } from "./SEATED_RISE";

/** Rise from the entered seat on the author's release, arrival and end. */
export function seatedRise(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSeatedTransitions.IRise>,
): ReturnType<typeof SEATED_RISE> {
  const {
    seatOff,
    standing,
    seconds,
    push,
  }: AutoMovieMotionHumanSeatedTransitions.IRise = context.params;
  return SEATED_RISE(context, {
    timing: {
      phases: [
        { name: "prepare", length: seatOff, fixed: true, event: false },
        {
          name: "seatOff",
          length: { type: "at", time: standing },
          event: false,
        },
        {
          name: "standing",
          length: { type: "at", time: seconds },
          event: false,
        },
      ],
    },
    operands: [
      AutoMovieMotionHumanBase.standUp({
        times: { seatOff: "seatOff", standing: "standing" },
        push,
      }),
    ],
  });
}
