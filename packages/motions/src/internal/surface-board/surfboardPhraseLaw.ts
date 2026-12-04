import type { IAutoMovieMotionHumanActionLaw, IAutoMovieMotionHumanSurface } from "@automovie/interface";
import { SURFACE_BOARD_INTERRUPTS } from "./SURFACE_BOARD_INTERRUPTS";
import { prepareSurfboardPhrase } from "./prepareSurfboardPhrase";

/**
 * Author a water entry, paddle and transfer from palms to feet.
 */
export const surfboardPhraseLaw: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.ISurfboardPhraseParams> =
  {
    name: "surfboardPhrase",
    interrupts: SURFACE_BOARD_INTERRUPTS,
    yields: ["head"],
    plan: prepareSurfboardPhrase,
  };
