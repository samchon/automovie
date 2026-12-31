import type * as iOverloadedPatch from "../internal/support-region/IOverloadedPatch";
import type * as iPressurePatch from "../internal/support-region/IPressurePatch";
import type * as iSupportContact from "../internal/support-region/ISupportContact";
import type * as iSupportDistance from "../internal/support-region/ISupportDistance";
import type * as iSupportLimit from "../internal/support-region/ISupportLimit";
import type * as iSupportOutline from "../internal/support-region/ISupportOutline";
import type * as iSupportRegion from "../internal/support-region/ISupportRegion";
import type * as iSupportRegionCorner from "../internal/support-region/ISupportRegionCorner";
import type * as iSupportRegionEdge from "../internal/support-region/ISupportRegionEdge";
import type * as iSupportRegionProps from "../internal/support-region/ISupportRegionProps";
import type * as iUnbalancedSupport from "../internal/support-region/IUnbalancedSupport";
import * as findOverloadedPatchModule from "../internal/support-region/findOverloadedPatch";
import * as prepareSupportDistanceModule from"../internal/support-region/prepareSupportDistance";
import * as prepareSupportOutlineModule from "../internal/support-region/prepareSupportOutline";
import * as prepareSupportRegionModule from "../internal/support-region/prepareSupportRegion";

/** Where the weight of a body may act while its contacts still hold it. */
export namespace AutoMoviePhysicsBalance {
  export const findOverloadedPatch = findOverloadedPatchModule.findOverloadedPatch;
  export const prepareSupportDistance = prepareSupportDistanceModule.prepareSupportDistance;
  export const prepareSupportOutline = prepareSupportOutlineModule.prepareSupportOutline;
  export const prepareSupportRegion = prepareSupportRegionModule.prepareSupportRegion;
  export type IOverloadedPatch = iOverloadedPatch.IOverloadedPatch;
  export type IPressurePatch = iPressurePatch.IPressurePatch;
  export type ISupportContact = iSupportContact.ISupportContact;
  export type ISupportDistance = iSupportDistance.ISupportDistance;
  export type ISupportLimit = iSupportLimit.ISupportLimit;
  export type ISupportOutline = iSupportOutline.ISupportOutline;
  export type ISupportRegion = iSupportRegion.ISupportRegion;
  export type ISupportRegionCorner = iSupportRegionCorner.ISupportRegionCorner;
  export type ISupportRegionEdge = iSupportRegionEdge.ISupportRegionEdge;
  export type ISupportRegionProps = iSupportRegionProps.ISupportRegionProps;
  export type IUnbalancedSupport = iUnbalancedSupport.IUnbalancedSupport;
}
