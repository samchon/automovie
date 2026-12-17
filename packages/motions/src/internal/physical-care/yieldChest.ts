import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanBearing } from "../../primitives/human/authoring/navigation/AutoMovieMotionHumanBearing";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { CHEST_YIELD } from "./CHEST_YIELD";

/** Let the sternum follow a pressing hand down and recoil with it. */
export function yieldChest(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICprChestResponse>,
): ReturnType<typeof CHEST_YIELD> {
  const { by, depth, seconds }: AutoMovieMotionHumanTasks.ICprChestResponse =
    context.params;
  return CHEST_YIELD(context, {
    timing: {
      phases: [{ name: "compressionWindow", length: seconds, fixed: true }],
    },
    groups: [
      [
        AutoMovieMotionHumanBearing.compress({
          site: { type: "site", site: "sternum" },
          by,
          depth,
          start: "compressionWindow",
          end: "end",
        }),
      ],
    ],
  });
}
