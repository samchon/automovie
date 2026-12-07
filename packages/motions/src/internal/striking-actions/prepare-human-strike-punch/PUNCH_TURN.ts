import type { IAutoMovieMotionHumanPunch } from "@automovie/interface";

import { STRIKING_STANCE } from "../STRIKING_STANCE";

export const PUNCH_TURN: Readonly<Record<IAutoMovieMotionHumanPunch.Hand, number>> = {
  rear: 2 * STRIKING_STANCE.turn,
  lead: -STRIKING_STANCE.turn,
};
