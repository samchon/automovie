import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * One candidate's try: the stance it reaches, or the refusal of its reach.
 */
export interface IReached<Stance> {
  stance: Stance | undefined;
  refused: AutoMovieMotionHumanRefusal | undefined;
}
