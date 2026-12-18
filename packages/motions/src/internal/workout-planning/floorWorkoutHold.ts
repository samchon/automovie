import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { performLayered } from "../layered-action/performLayered";

type Instant = "settle" | "supported" | "held" | "start" | "end";

/** Bear on two palms and two feet at their stations and hold. */
export function floorWorkoutHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IFloorHold>,
): ReturnType<typeof performLayered> {
  const { kind, approach, hold, palms, feet }: AutoMovieMotionHumanWorkout.IFloorHold =
    context.params;
  return performLayered<Instant>(context, {
    timing: {
      phases: [
        { name: "settle", length: approach, event: false, fixed: true },
        { name: "supported", length: hold, fixed: true },
        { name: "held", length: 0 },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<Instant>({
        contacts: (["left", "right"] as const).flatMap(
          (side): IAutoMovieMotionHumanBase.ISupportContact<Instant>[] => [
            {
              effector: { type: "hand", side, surface: "palm" },
              target: palms[side],
            },
            {
              effector: {
                type: "foot",
                side,
                point: kind === "plank" ? "toe" : "sole",
              },
              target: feet[side],
            },
          ],
        ),
        ends: "leaning",
      }),
    ],
    decisive: "supported",
    interrupts: {},
  });
}
