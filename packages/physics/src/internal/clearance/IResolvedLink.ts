import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { IClearancePart } from "./IClearancePart";

/** Solids and any preparation fault of one link at a pose. */
export interface IResolvedLink {
  readonly part: IClearancePart;
  readonly solids: readonly IAutoMovieRigSolid[];
  readonly fault: string | null;
  readonly dynamic: boolean;
}
