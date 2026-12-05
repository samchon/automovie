import type {
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import type {
  IHumanQuadraticInteriorSessionSession,
} from "./IHumanQuadraticInteriorSessionSession";

/**
 * A solve's state, and the session the caller's next solve takes, absent for a
 * solve alone.
 */
interface ISolved {
  state: IAutoMovieMotionHumanQuadraticProgram.IState | undefined;
  session: IHumanQuadraticInteriorSessionSession | undefined;
}

export type { ISolved as IHumanQuadraticInteriorSolution };
