import type { IFixedHumanHandover } from "../../action-preparation/IFixedHumanHandover";
import type { IPlacedLegFit } from "../../limb-swivel/IPlacedLegFit";
import type { IMountPalmPlacement } from "./IMountPalmPlacement";

/** Named supports stay live. Only identical limb inputs can share a fit. */
export interface IMountFixedPlans extends NonNullable<IFixedHumanHandover["fixed"]> {
  mountLegs?: IPlacedLegFit[];
  mountPalms?: IMountPalmPlacement;
}
