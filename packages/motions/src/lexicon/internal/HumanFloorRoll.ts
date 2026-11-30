import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { roll } from "../../floor/internal/roll";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Rolls on the floor, each a row of the roll law. Register the rows a film
 * uses.
 */
export namespace HumanFloorRoll {
  /*
   * A forward roll: crouch, roll over the back forward, rise on the feet.
   * Crouches and rises in about 0.7 s each, with about 1.1 s for the turn.
   * Skill and seed vary those provisional times.
   */
  export const forwardRoll: IAutoMovieMotionHumanActionLaw<
    IAutoMovieMotionHumanLexiconParams["floorRoll"]["forwardRoll"]
  > = AutoMovieMotionHumanActionRow.of("forwardRoll", roll, {
    direction: "forward",
  });

  /*
   * A backward roll: crouch, roll over the back backward, rise on the feet.
   * Crouches and rises in about 0.7 s each, with about 1.1 s for the turn.
   * Skill and seed vary those provisional times.
   */
  export const backwardRoll: IAutoMovieMotionHumanActionLaw<
    IAutoMovieMotionHumanLexiconParams["floorRoll"]["backwardRoll"]
  > = AutoMovieMotionHumanActionRow.of("backwardRoll", roll, {
    direction: "backward",
  });
}
