import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";

/** The staged bodies of a film on their drawn models. */
export interface IFilmBodies {
  /** Write the bodies of the play that a placement shows, and hide those of the last one. */
  readonly place: (seconds: number, placed?: IShotEffectPlacement) => void;

  /** What the last placement could not show. */
  readonly diagnostics: () => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;
}
