import type { ICapturePointProps as CapturePointProps } from "../internal/center-of-mass/ICapturePointProps";
import type { ICapturePointResult as CapturePointResult } from "../internal/center-of-mass/ICapturePointResult";
import type { ICenterOfMassEnclosure as CenterOfMassEnclosure } from "../internal/center-of-mass/ICenterOfMassEnclosure";
import type { ICenterOfMassEnclosureResult as CenterOfMassEnclosureResult } from "../internal/center-of-mass/ICenterOfMassEnclosureResult";
import type { IPreparedMassModel as Prepared } from "../internal/center-of-mass/IPreparedMassModel";
import type { ISupportMarginEvaluation as SupportMarginEvaluation } from "../internal/center-of-mass/ISupportMarginEvaluation";
import { evaluateSupportMargin as internalEvaluateSupportMargin } from "../internal/center-of-mass/evaluateSupportMargin";
import { harmonicRelease as release } from "../internal/center-of-mass/harmonicRelease";
import { prepareMarkBalance as internalPrepareMarkBalance } from "../internal/center-of-mass/prepareMarkBalance";
import { prepareMassModel as internalPrepareMassModel } from "../internal/center-of-mass/prepareMassModel";
import { prepareResolveBalanceOutcome as internalPrepareResolveBalanceOutcome } from "../internal/center-of-mass/prepareResolveBalanceOutcome";
import { prepareResolveCenterOfMassExtrapolate as internalPrepareResolveCenterOfMassExtrapolate } from "../internal/center-of-mass/prepareResolveCenterOfMassExtrapolate";
import { resolveCapturePoint as internalResolveCapturePoint } from "../internal/center-of-mass/resolveCapturePoint";
import { resolveCenterOfMass as internalResolveCenterOfMass } from "../internal/center-of-mass/resolveCenterOfMass";
import { resolveCenterOfMassEnclosure as internalResolveCenterOfMassEnclosure } from "../internal/center-of-mass/resolveCenterOfMassEnclosure";
import { resolveCenterOfMassFrequency as internalResolveCenterOfMassFrequency } from "../internal/center-of-mass/resolveCenterOfMassFrequency";
import { resolveCenterOfMassFromRig as internalResolveCenterOfMassFromRig } from "../internal/center-of-mass/resolveCenterOfMassFromRig";
import type { ISupportContact as SupportContact } from "../internal/support-region/ISupportContact";
import type { ISupportLimit as SupportLimit } from "../internal/support-region/ISupportLimit";
import type { ISupportRegion as SupportRegion } from "../internal/support-region/ISupportRegion";
import type { ISupportRegionCorner as SupportRegionCorner } from "../internal/support-region/ISupportRegionCorner";
import type { ISupportRegionEdge as SupportRegionEdge } from "../internal/support-region/ISupportRegionEdge";
import type { ISupportRegionProps as SupportRegionProps } from "../internal/support-region/ISupportRegionProps";
import type { IUnbalancedSupport as UnbalancedSupport } from "../internal/support-region/IUnbalancedSupport";
import { prepareSupportRegion as internalPrepareSupportRegion } from "../internal/support-region/prepareSupportRegion";

/** Segment masses, posed balance and impulse recovery. */
export namespace AutoMoviePhysicsBalance {
  /** Pivot offsets from the suspended point and drop after release, in metres. */
  export const harmonicRelease = release;

  /** A horizontal release and its landing in the vertical plane of travel. */
  export interface IRelease {
    /** Seconds from rest to the first bottom crossing. */
    readonly release: number;
    /** Seconds from release to landing. */
    readonly air: number;
    /** Signed landing distance from the pivot along the horizontal axis, metres. */
    readonly distance: number;
    /** Vertical distance from pivot to landing, metres. */
    readonly below: number;
  }
  export const evaluateSupportMargin = internalEvaluateSupportMargin;
  export const prepareMarkBalance = internalPrepareMarkBalance;
  export const prepareMassModel = internalPrepareMassModel;
  export const prepareResolveBalanceOutcome = internalPrepareResolveBalanceOutcome;
  export const prepareResolveCenterOfMassExtrapolate = internalPrepareResolveCenterOfMassExtrapolate;
  export const prepareSupportRegion = internalPrepareSupportRegion;
  export const resolveCapturePoint = internalResolveCapturePoint;
  export const resolveCenterOfMass = internalResolveCenterOfMass;
  export const resolveCenterOfMassEnclosure = internalResolveCenterOfMassEnclosure;
  export const resolveCenterOfMassFrequency = internalResolveCenterOfMassFrequency;
  export const resolveCenterOfMassFromRig = internalResolveCenterOfMassFromRig;
  export type ICapturePointProps = CapturePointProps;
  export type ICapturePointResult = CapturePointResult;
  export type ICenterOfMassEnclosure = CenterOfMassEnclosure;
  export type ICenterOfMassEnclosureResult = CenterOfMassEnclosureResult;
  export type IPreparedMassModel = Prepared;
  export type ISupportMarginEvaluation = SupportMarginEvaluation;
  export type ISupportContact = SupportContact;
  export type ISupportLimit = SupportLimit;
  export type ISupportRegion = SupportRegion;
  export type ISupportRegionCorner = SupportRegionCorner;
  export type ISupportRegionEdge = SupportRegionEdge;
  export type ISupportRegionProps = SupportRegionProps;
  export type IUnbalancedSupport = UnbalancedSupport;
}
