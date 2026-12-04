import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The outgoing cut from the vault into rising once the performer is lying. */
export const POLE_VAULT_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "rise", window: "fromRelax", blend: "smooth" }],
  });
