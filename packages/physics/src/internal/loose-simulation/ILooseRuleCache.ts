import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { ILooseRule } from "./ILooseRule";

/** Request-scoped cache for repeated material-pair softness, layer/side tables, and damping ratios. */
export interface ILooseRuleCache {
  readonly ratios: Map<number, number>;
  /** Explicit pair measurements shared by all matching pieces in this request. */
  measured?: Map<IAutoMovieRigMaterial.IPressed, ILooseRuleCache.ISoft>;
  /** Rebound limits keyed by the ordered layers, including a measured absence. */
  returns?: Map<ILooseRule["layers"], number | null>;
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
