import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanTextile } from "../../templates/everyday/tasks/AutoMovieMotionHumanTextile";
import { performLayered } from "../layered-action/performLayered";

/** Swing a held staff out, back and to rest; the cloth follows its hoist. */
export function waveStaff(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTextile.IWave>,
): ReturnType<typeof performLayered> {
  const { staff, side, frame, outward, inward, settle }: AutoMovieMotionHumanTextile.IWave =
    context.params;
  return performLayered<"start" | "swing" | "extended" | "reversed" | "end">(
    context,
    {
      decisive: "reversed",
      timing: {
        phases: [
          { name: "swing", length: outward.seconds, fixed: true, event: false },
          { name: "extended", length: inward.seconds, fixed: true },
          { name: "reversed", length: settle.seconds, fixed: true },
        ],
        names: { end: "settled" },
      },
      effects: [
        AutoMovieMotionHumanCustody.move({
          lead: side,
          prop: staff,
          frame,
          path: [
            { time: "extended", pose: outward.pose },
            { time: "reversed", pose: inward.pose },
            { time: "end", pose: settle.pose },
          ],
          recourse: [],
        }),
      ],
    },
  );
}
