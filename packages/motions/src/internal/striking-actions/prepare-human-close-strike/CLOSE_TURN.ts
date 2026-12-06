import type { IAutoMovieMotionHumanCloseStrike } from "@automovie/interface";

export const CLOSE_TURN: Readonly<Record<
  IAutoMovieMotionHumanCloseStrike.Technique,
  Readonly<Record<"lead" | "rear", number>>
>> = {
  horizontalElbow: { rear: 50, lead: -40 },
  risingElbow: { rear: 30, lead: -24 },
  descendingElbow: { rear: 20, lead: -16 },
  spinningElbow: { rear: 0, lead: 0 },
  spinningBackfist: { rear: 0, lead: 0 },
  headbutt: { rear: 0, lead: 0 },
};
