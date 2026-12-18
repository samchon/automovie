import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartScoot,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { SEATED_SHIFT } from "./SEATED_SHIFT";

/** Shift along the seat, the seconds left out taken from the shift itself. */
export function seatedShift(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSeatedTransitions.IShift>,
): ReturnType<typeof SEATED_SHIFT> {
  const {
    side,
    by,
    seatOff,
    seatContact,
    seconds,
  }: AutoMovieMotionHumanSeatedTransitions.IShift = context.params;
  const operation: IAutoMovieMotionHumanPartScoot<"seatOff" | "seatContact"> =
    AutoMovieMotionHumanBase.scoot({
      times: { seatOff: "seatOff", seatContact: "seatContact" },
      by,
      side,
    });
  return SEATED_SHIFT(context, {
    timing: {
      phases: [
        {
          name: "prepare",
          length:
            seatOff ??
            AutoMovieMotionHumanBase.measureScoot(operation, {
              end: "seatOff",
            }),
          fixed: true,
          event: false,
        },
        {
          name: "seatOff",
          length:
            seatContact === undefined
              ? AutoMovieMotionHumanBase.measureScoot(operation, {
                  start: "seatOff",
                  end: "seatContact",
                })
              : { type: "at", time: seatContact },
          fixed: true,
          event: false,
        },
        {
          name: "seatContact",
          length:
            seconds === undefined
              ? AutoMovieMotionHumanBase.measureScoot(operation, {
                  start: "seatContact",
                })
              : { type: "at", time: seconds },
          fixed: true,
          event: false,
        },
      ],
    },
    operands: [operation],
  });
}
