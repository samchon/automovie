import type { IAutoMovieAffordance } from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_TURNS } from "../../grasp/HUMAN_GRIP_CANDIDATES_TURNS";

/*
 * The grasp a pick up chooses from a stance (`pickUp`): the grip's turn and
 * tilt the arm reaches best, judged by the fit over the grasp, the lifted pose
 * and any use's pose. Without a use, the grip is taken as the archetype
 * declares it: turned only within its declared symmetry (`TURNS`), and tilted
 * only where a round handle lies diagonally across a power grip's palm
 * (`humanGripCandidatesTilts`).
 */

/**
 * The turns about the wrapped axis a grip is taken at without a use, degrees,
 * by its declared symmetry (`HUMAN_GRIP_CANDIDATES_TURNS`).
 */
export const TURNS: Readonly<
  Record<NonNullable<IAutoMovieAffordance["symmetry"]>, readonly number[]>
> = HUMAN_GRIP_CANDIDATES_TURNS;
