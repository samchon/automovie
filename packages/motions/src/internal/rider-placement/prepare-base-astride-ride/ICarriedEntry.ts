import type {
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The carried constant pose's source and its admitted windows. */
export interface ICarriedEntry {
  opening: IAutoMovieRigidTransform;
  input: IAutoMovieMotionHumanPreparedInput;
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];
}
