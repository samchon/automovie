import type { IFreeFlightInertiaSample as internalIFreeFlightInertiaSample } from "../internal/body-momentum/IFreeFlightInertiaSample";
import type { IFreeFlightRotationRecord as internalIFreeFlightRotationRecord } from "../internal/body-momentum/IFreeFlightRotationRecord";
import type { IFreeFlightRotationResult as internalIFreeFlightRotationResult } from "../internal/body-momentum/IFreeFlightRotationResult";
import type { IFreeFlightSpinProps as internalIFreeFlightSpinProps } from "../internal/body-momentum/IFreeFlightSpinProps";
import type { IFreeFlightTurnProps as internalIFreeFlightTurnProps } from "../internal/body-momentum/IFreeFlightTurnProps";
import type { IMomentumMeasure as internalIMomentumMeasure } from "../internal/body-momentum/IMomentumMeasure";
import type { IPosedBody as internalIPosedBody } from "../internal/body-momentum/IPosedBody";
import type { IPrincipalMassFrame as internalIPrincipalMassFrame } from "../internal/body-momentum/IPrincipalMassFrame";
import { integrateFreeFlightRotation as internalIntegrateFreeFlightRotation } from "../internal/body-momentum/integrateFreeFlightRotation";
import { prepareApplyMomentumTensor as internalPrepareApplyMomentumTensor } from "../internal/body-momentum/prepareApplyMomentumTensor";
import { prepareFreeFlightSpin as internalPrepareFreeFlightSpin } from "../internal/body-momentum/prepareFreeFlightSpin";
import { prepareFreeFlightTurn as internalPrepareFreeFlightTurn } from "../internal/body-momentum/prepareFreeFlightTurn";
import { prepareResolveMomentum as internalPrepareResolveMomentum } from "../internal/body-momentum/prepareResolveMomentum";
import { prepareResolveMomentumBetween as internalPrepareResolveMomentumBetween } from "../internal/body-momentum/prepareResolveMomentumBetween";
import { prepareResolveMomentumInertia as internalPrepareResolveMomentumInertia } from "../internal/body-momentum/prepareResolveMomentumInertia";
import { prepareResolveMomentumParts as internalPrepareResolveMomentumParts } from "../internal/body-momentum/prepareResolveMomentumParts";
import { prepareResolveMomentumPose as internalPrepareResolveMomentumPose } from "../internal/body-momentum/prepareResolveMomentumPose";
import { prepareResolveMomentumRates as internalPrepareResolveMomentumRates } from "../internal/body-momentum/prepareResolveMomentumRates";
import { resolveMomentumPrincipal as internalResolveMomentumPrincipal } from "../internal/body-momentum/resolveMomentumPrincipal";

/** Rigid-body momentum and inertia for posed mass segments in a common frame. */
export namespace AutoMoviePhysicsMomentumOperations {
  export type IFreeFlightInertiaSample = internalIFreeFlightInertiaSample;
  export type IFreeFlightRotationRecord = internalIFreeFlightRotationRecord;
  export type IFreeFlightRotationResult = internalIFreeFlightRotationResult;
  export type IFreeFlightSpinProps = internalIFreeFlightSpinProps;
  export type IFreeFlightTurnProps = internalIFreeFlightTurnProps;
  export type IMomentumMeasure = internalIMomentumMeasure;
  export type IPosedBody = internalIPosedBody;
  export type IPrincipalMassFrame = internalIPrincipalMassFrame;
  /** Integrate free-flight rigid-body rotation and angular-momentum tangents (MuJoCo `da8449a1`). */
  export const integrateFreeFlightRotation = internalIntegrateFreeFlightRotation;
  /** Turn a body in free flight by the one angular momentum that meets its declared turn, or return null when none was found. */
  export const prepareFreeFlightTurn = internalPrepareFreeFlightTurn;
  /** Turn a body in free flight by the angular momentum it leaves its support with, or return null for a body without inertia. */
  export const prepareFreeFlightSpin = internalPrepareFreeFlightSpin;
  export const prepareApplyMomentumTensor = internalPrepareApplyMomentumTensor;
  export const prepareResolveMomentum = internalPrepareResolveMomentum;
  export const prepareResolveMomentumBetween = internalPrepareResolveMomentumBetween;
  export const prepareResolveMomentumInertia = internalPrepareResolveMomentumInertia;
  export const prepareResolveMomentumParts = internalPrepareResolveMomentumParts;
  export const prepareResolveMomentumPose = internalPrepareResolveMomentumPose;
  export const prepareResolveMomentumRates = internalPrepareResolveMomentumRates;
  export const resolveMomentumPrincipal = internalResolveMomentumPrincipal;
}
