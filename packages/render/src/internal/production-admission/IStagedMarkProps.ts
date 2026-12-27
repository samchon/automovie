import type { IAutoMovieConstraintError } from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";

/** A placed staging and the picture that its marks are drawn into. */
export interface IStagedMarkProps extends Omit<
  AutoMovieRenderDraw.IStagedMarksProps,
  "loads"
> {
  /** Read the last placement only when the picture needs forces. */
  readonly loads: () => AutoMovieRenderDraw.IStagedMarksProps["loads"];
  /** The film reports its own load reader's findings at the placement. */
  readonly report?: (error: IAutoMovieConstraintError) => void;
}
