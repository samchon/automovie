import type { IMomentumMeasure as internalIMomentumMeasure } from "../internal/body-momentum/IMomentumMeasure";
import type { IPosedBody as internalIPosedBody } from "../internal/body-momentum/IPosedBody";
import type { IPrincipalMassFrame as internalIPrincipalMassFrame } from "../internal/body-momentum/IPrincipalMassFrame";
import { prepareApplyMomentumTensor as internalPrepareApplyMomentumTensor } from "../internal/body-momentum/prepareApplyMomentumTensor";
import { prepareResolveMomentum as internalPrepareResolveMomentum } from "../internal/body-momentum/prepareResolveMomentum";
import { prepareResolveMomentumBetween as internalPrepareResolveMomentumBetween } from "../internal/body-momentum/prepareResolveMomentumBetween";
import { prepareResolveMomentumInertia as internalPrepareResolveMomentumInertia } from "../internal/body-momentum/prepareResolveMomentumInertia";
import { prepareResolveMomentumParts as internalPrepareResolveMomentumParts } from "../internal/body-momentum/prepareResolveMomentumParts";
import { prepareResolveMomentumPose as internalPrepareResolveMomentumPose } from "../internal/body-momentum/prepareResolveMomentumPose";
import { prepareResolveMomentumRates as internalPrepareResolveMomentumRates } from "../internal/body-momentum/prepareResolveMomentumRates";
import { resolveMomentumPrincipal as internalResolveMomentumPrincipal } from "../internal/body-momentum/resolveMomentumPrincipal";

/** Rigid-body momentum and inertia for posed mass segments in a common frame. */
export namespace AutoMoviePhysicsMomentumOperations {
  export type IMomentumMeasure = internalIMomentumMeasure;
  export type IPosedBody = internalIPosedBody;
  export type IPrincipalMassFrame = internalIPrincipalMassFrame;
  export const prepareApplyMomentumTensor = internalPrepareApplyMomentumTensor;
  export const prepareResolveMomentum = internalPrepareResolveMomentum;
  export const prepareResolveMomentumBetween = internalPrepareResolveMomentumBetween;
  export const prepareResolveMomentumInertia = internalPrepareResolveMomentumInertia;
  export const prepareResolveMomentumParts = internalPrepareResolveMomentumParts;
  export const prepareResolveMomentumPose = internalPrepareResolveMomentumPose;
  export const prepareResolveMomentumRates = internalPrepareResolveMomentumRates;
  export const resolveMomentumPrincipal = internalResolveMomentumPrincipal;
}
