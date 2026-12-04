import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingAdvance,
} from "@automovie/interface";

/** Read the staged foot travel from the actor's stature and chosen movement. */
export function readStrikingAdvanceTravel(
  context: ITravelContext,
  advance: IAutoMovieMotionHumanStrikingAdvance.Advance,
): number {
  return advance === "none"
    ? 0
    : (advance === "lunge" ? LUNGE : STEP) * context.body.measure.stature;
}

interface ITravelContextBody {
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "stature">;
}

interface ITravelContext {
  body: ITravelContextBody;
}

const LUNGE: number = 0.45;

const STEP: number = 0.2;
