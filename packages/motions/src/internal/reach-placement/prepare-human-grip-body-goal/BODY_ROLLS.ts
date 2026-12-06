import { HUMAN_GRIP_CANDIDATES_TURNS } from "../../grasp/HUMAN_GRIP_CANDIDATES_TURNS";

/** Rank rolls in the existing round grasp family nearest its declared tangent. */
export const BODY_ROLLS: readonly number[] = [...HUMAN_GRIP_CANDIDATES_TURNS.round].sort(
  (a: number, b: number): number => Math.abs(a) - Math.abs(b),
);
