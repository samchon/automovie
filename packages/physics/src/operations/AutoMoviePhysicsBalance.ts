import type { IPreparedMassModel as Prepared } from "../internal/center-of-mass/IPreparedMassModel";
import { harmonicRelease as release } from "../internal/center-of-mass/harmonicRelease";
import { prepareMarkBalance as internalPrepareMarkBalance } from "../internal/center-of-mass/prepareMarkBalance";
import { prepareMassModel as internalPrepareMassModel } from "../internal/center-of-mass/prepareMassModel";
import { prepareResolveBalanceOutcome as internalPrepareResolveBalanceOutcome } from "../internal/center-of-mass/prepareResolveBalanceOutcome";
import { prepareResolveCenterOfMassExtrapolate as internalPrepareResolveCenterOfMassExtrapolate } from "../internal/center-of-mass/prepareResolveCenterOfMassExtrapolate";
import { resolveCenterOfMass as internalResolveCenterOfMass } from "../internal/center-of-mass/resolveCenterOfMass";
import { resolveCenterOfMassFrequency as internalResolveCenterOfMassFrequency } from "../internal/center-of-mass/resolveCenterOfMassFrequency";
import { resolveCenterOfMassFromRig as internalResolveCenterOfMassFromRig } from "../internal/center-of-mass/resolveCenterOfMassFromRig";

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
  export const prepareMarkBalance = internalPrepareMarkBalance;
  export const prepareMassModel = internalPrepareMassModel;
  export const prepareResolveBalanceOutcome = internalPrepareResolveBalanceOutcome;
  export const prepareResolveCenterOfMassExtrapolate = internalPrepareResolveCenterOfMassExtrapolate;
  export const resolveCenterOfMass = internalResolveCenterOfMass;
  export const resolveCenterOfMassFrequency = internalResolveCenterOfMassFrequency;
  export const resolveCenterOfMassFromRig = internalResolveCenterOfMassFromRig;
  export type IPreparedMassModel = Prepared;
}
