import type { ISupportContact as SupportContact } from "../internal/support-region/ISupportContact";
import type { ISupportLimit as SupportLimit } from "../internal/support-region/ISupportLimit";
import type { ISupportRegion as SupportRegion } from "../internal/support-region/ISupportRegion";
import type { ISupportRegionCorner as SupportRegionCorner } from "../internal/support-region/ISupportRegionCorner";
import type { ISupportRegionEdge as SupportRegionEdge } from "../internal/support-region/ISupportRegionEdge";
import type { ISupportRegionProps as SupportRegionProps } from "../internal/support-region/ISupportRegionProps";
import type { IUnbalancedSupport as UnbalancedSupport } from "../internal/support-region/IUnbalancedSupport";
import { prepareSupportRegion as internalPrepareSupportRegion } from "../internal/support-region/prepareSupportRegion";

/** Where the weight of a body may act while its contacts still hold it. */
export namespace AutoMoviePhysicsBalance {
  export const prepareSupportRegion = internalPrepareSupportRegion;
  export type ISupportContact = SupportContact;
  export type ISupportLimit = SupportLimit;
  export type ISupportRegion = SupportRegion;
  export type ISupportRegionCorner = SupportRegionCorner;
  export type ISupportRegionEdge = SupportRegionEdge;
  export type ISupportRegionProps = SupportRegionProps;
  export type IUnbalancedSupport = UnbalancedSupport;
}
