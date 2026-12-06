import { HUMAN_GRIP_CANDIDATES_STEP } from "../../grasp/HUMAN_GRIP_CANDIDATES_STEP";

/** Try contact-preserving attitudes in order of deviation from the preferred one. */
export const CONTACT_TURNS: readonly number[] = [0, 1, -1, 2, -2, 3, -3].map(
  (steps: number): number => steps * HUMAN_GRIP_CANDIDATES_STEP,
);
