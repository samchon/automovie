import type { IAutoMovieMeshCriticalVertex } from "@automovie/interface";

import type { IRecoveryLevelStation } from "./IRecoveryLevelStation";

/** Where a mesh is cut, and what lies between the cuts. */
export interface IRecoveryLevelPlan {
  /** The cuts in increasing height. */
  stations: IRecoveryLevelStation[];

  /** The points of cones and corners, each closing or opening one curve. */
  tips: IAutoMovieMeshCriticalVertex[];

  /** Faces around ridges, whose curves end just before them. */
  ridges: ReadonlySet<number>[];

  /** Vertices whose faces form neither a closed nor an open fan. */
  unresolved: IAutoMovieMeshCriticalVertex[];

  /** Heights of flat steps left out for lack of sections. */
  sloped: number[];

  /** Cuts the plan needs. */
  sections: number;
}
