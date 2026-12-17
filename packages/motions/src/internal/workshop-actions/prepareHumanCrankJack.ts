import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { prepareJackDrive } from "./prepareJackDrive";
import { prepareWheelStrokePhases } from "./prepareWheelStrokePhases";

/** Grip the crank handle and move the jack on its declared articulation. */
export function prepareHumanCrankJack(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IJackCrank>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { handle, side, angle }: AutoMovieMotionHumanUtensilTasks.IJackCrank = context.params;
  const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side, axis: "side" },
  );
  if (!free.success) return free;
  const clock: ReturnType<typeof prepareWheelStrokePhases> =
    prepareWheelStrokePhases(context, context.params);
  if (!clock.success) return clock;
  const prepared: ReturnType<typeof prepareJackDrive> = prepareJackDrive(
    context,
    {
      clocks: [clock.value],
      operands: [
        {
          type: "gripDrive",
          props: {
            target: handle,
            effector: { type: "hand", surface: "grip", side },
            mechanism: { type: "turn", angle },
            time: "engaged",
            holdEnd: "turned",
            end: "returned",
          },
        },
      ],
    },
  );
  return free.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...free.warnings, ...(prepared.warnings ?? [])],
      };
}
