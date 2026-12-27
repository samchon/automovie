import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { IObserveSweptCollisionProps } from "./IObserveSweptCollisionProps";

/** What a placed layer left out of its search for pairs, and where to say it. */
export interface IReportCollisionScopeProps extends Pick<
  IObserveSweptCollisionProps,
  "key" | "report"
> {
  /** The parts without bounds, those of proxy geometry and the closed groups. */
  readonly scope: Readonly<
    Pick<
      IAutoMovieSceneCollision.IResult,
      "unboundedParts" | "proxyParts" | "internalGroups"
    >
  >;
  /** Why a part has no bounds, by its name. */
  readonly reasons: ReadonlyMap<string, string>;
  /** The jointed bodies, whose own parts are no pairs. */
  readonly bodies: readonly string[];
  /** Whether delivery requires the checks of the layer. */
  readonly required: boolean;
}
