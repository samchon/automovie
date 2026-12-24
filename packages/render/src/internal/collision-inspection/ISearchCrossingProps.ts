import type * as THREE from "three";

import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { IPosedSurface } from "./IPosedSurface";

/** Two drawn surfaces of which one at least bounds no solid. */
export interface ISearchCrossingProps extends Pick<
  IFindCollisionWitnessProps,
  "allowance" | "budget" | "observeAllowed"
> {
  /** One part of the pair. */
  readonly first: ISearchCrossingProps.IPart;

  /** The other part. */
  readonly second: ISearchCrossingProps.IPart;
}
export namespace ISearchCrossingProps {
  export interface IPart {
    /** The part's identity. */
    readonly id: string;

    /** Its drawn surface. */
    readonly surface: IPosedSurface;

    /** Which points of the surface are the part's; all when absent. */
    readonly owns?: ((point: THREE.Vector3) => boolean) | undefined;
  }
}
