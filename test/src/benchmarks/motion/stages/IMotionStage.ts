import type {
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieStaging,
} from "@automovie/interface";

/** A staging to measure. The session already has everything that it names. */
export interface IMotionStage {
  /** Who and what there is, and what happens. */
  readonly staging: IAutoMovieStaging;

  /** The people and models that the bodies of the staging refer to. */
  readonly declarations: readonly (IAutoMovieHumanInput | IAutoMovieModelDeclaration)[];
}
