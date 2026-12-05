import type { IHumanBoardHandoverHold } from "./IHumanBoardHandoverHold";

/**
 * Whether the plan's arms can hold the given holds at a local second, by the
 * trajectory's own still problem.
 */
export type IHumanBoardHandoverStands = (t: number, holds: readonly IHumanBoardHandoverHold[]) => boolean;
