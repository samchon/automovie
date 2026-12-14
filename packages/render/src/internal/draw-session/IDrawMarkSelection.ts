import type {
  IAutoMovieConstraintError,
  IAutoMovieMark,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/** The last selection bound on a placement. Findings belong to each read. */
export interface IDrawMarkSelection {
  readonly patterns: readonly string[];
  readonly factory: NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]>;
  read(
    seconds: number,
    report?: (findings: readonly IAutoMovieConstraintError[]) => void,
  ): readonly IAutoMovieMark[];
}
