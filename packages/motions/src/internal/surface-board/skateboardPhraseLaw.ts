import type { IAutoMovieMotionHumanActionLaw, IAutoMovieMotionHumanSurface } from "@automovie/interface";
import { SURFACE_BOARD_INTERRUPTS } from "./SURFACE_BOARD_INTERRUPTS";
import { prepareSkateboardPhrase } from "./prepareSkateboardPhrase";

/**
 * Author a ground push, deck turn and landing from an ollie.
 *
 * The board animator owns its trajectory. Existing deck affordances and
 * authored phase ratios determine the rider's plants.
 */
export const skateboardPhraseLaw: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.ISkateboardPhraseParams> =
  {
    name: "skateboardPhrase",
    interrupts: SURFACE_BOARD_INTERRUPTS,
    yields: ["head"],
    plan: prepareSkateboardPhrase,
  };
