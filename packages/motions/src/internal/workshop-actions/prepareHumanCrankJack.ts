import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { JACK_CRANK } from "./JACK_CRANK";

/** Take the jack's handle, turn it once and let go. */
export function prepareHumanCrankJack(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IJackCrank>,
): ReturnType<typeof JACK_CRANK> {
  const { handle, side, angle }: AutoMovieMotionHumanUtensilTasks.IJackCrank = context.params;
  return JACK_CRANK(context, {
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
  });
}
