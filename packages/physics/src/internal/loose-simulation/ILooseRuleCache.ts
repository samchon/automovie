import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { ILooseRule } from "./ILooseRule";

/** Span-scoped cache for repeated material-pair softness, layer/side tables, and damping ratios. */
export interface ILooseRuleCache {
  readonly ratios: Map<number, number>;
  readonly unstated: Map<IAutoMovieRigMaterial | null, Map<IAutoMovieRigMaterial | null, ILooseRuleCache.ISoft>>;
  readonly stated: Map<IAutoMovieRigMaterial | null, Map<IAutoMovieRigMaterial | null, ILooseRuleCache.ISoft>>;
}
export namespace ILooseRuleCache {
  export interface ISoft {
    readonly give: ILooseRule["give"];
    readonly layers: ILooseRule["layers"];
    readonly sides: ILooseRule["sides"];
    readonly preparedLayers?: ILooseRule["preparedLayers"];
    readonly preparedSides?: ILooseRule["preparedSides"];
  }
}
