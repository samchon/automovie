import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A candidate's stance, or its reach refusal: Algorithm 1's try of one base
 * pose. Any other error propagates.
 */
export function prepareHumanTouchStanceReached<Candidate, Stance>(
  reach: (candidate: Candidate) => Stance,
): (candidate: Candidate) => IReached<Stance> {
  return (candidate: Candidate): IReached<Stance> => {
    try {
      return { stance: reach(candidate), refused: undefined };
    } catch (error: unknown) {
      if (
        !(error instanceof AutoMovieMotionHumanRefusal) ||
        error.kind !== "reach"
      )
        throw error;
      return { stance: undefined, refused: error };
    }
  };
}

/**
 * One candidate's try: the stance it reaches, or the refusal of its reach.
 */
interface IReached<Stance> {
  stance: Stance | undefined;
  refused: AutoMovieMotionHumanRefusal | undefined;
}
