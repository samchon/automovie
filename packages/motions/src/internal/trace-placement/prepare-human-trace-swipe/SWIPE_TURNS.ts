import { HUMAN_GRIP_CANDIDATES_STEP } from "../../grasp/HUMAN_GRIP_CANDIDATES_STEP";

/** Prefer the screen tangent, then the nearest available in-plane rolls. */
export const SWIPE_TURNS: readonly number[] = [
  0,
  ...Array.from({ length: 180 / HUMAN_GRIP_CANDIDATES_STEP }, (_, i) => {
    const turn: number = (i + 1) * HUMAN_GRIP_CANDIDATES_STEP;
    return turn === 180 ? [turn] : [turn, -turn];
  }).flat(),
];
