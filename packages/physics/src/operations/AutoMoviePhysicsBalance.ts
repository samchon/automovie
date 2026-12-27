import type { ISupportContact as SupportContact } from "../internal/support-region/ISupportContact";
import type { ISupportDistance as SupportDistance } from "../internal/support-region/ISupportDistance";
import type { ISupportLimit as SupportLimit } from "../internal/support-region/ISupportLimit";
import type { ISupportOutline as SupportOutline } from "../internal/support-region/ISupportOutline";
import type { ISupportRegion as SupportRegion } from "../internal/support-region/ISupportRegion";
import type { ISupportRegionCorner as SupportRegionCorner } from "../internal/support-region/ISupportRegionCorner";
import type { ISupportRegionEdge as SupportRegionEdge } from "../internal/support-region/ISupportRegionEdge";
import type { ISupportRegionProps as SupportRegionProps } from "../internal/support-region/ISupportRegionProps";
import type { IUnbalancedSupport as UnbalancedSupport } from "../internal/support-region/IUnbalancedSupport";
import { prepareSupportDistance as internalPrepareSupportDistance } from "../internal/support-region/prepareSupportDistance";
import { prepareSupportOutline as internalPrepareSupportOutline } from "../internal/support-region/prepareSupportOutline";
import { prepareSupportRegion as internalPrepareSupportRegion } from "../internal/support-region/prepareSupportRegion";

/** Where the weight of a body may act while its contacts still hold it. */
export namespace AutoMoviePhysicsBalance {
  export const prepareSupportDistance = internalPrepareSupportDistance;
  export const prepareSupportOutline = internalPrepareSupportOutline;
  export const prepareSupportRegion = internalPrepareSupportRegion;
  export type ISupportContact = SupportContact;
  export type ISupportDistance = SupportDistance;
  export type ISupportLimit = SupportLimit;
  export type ISupportOutline = SupportOutline;
  export type ISupportRegion = SupportRegion;
  export type ISupportRegionCorner = SupportRegionCorner;
  export type ISupportRegionEdge = SupportRegionEdge;
  export type ISupportRegionProps = SupportRegionProps;
  export type IUnbalancedSupport = UnbalancedSupport;
}
