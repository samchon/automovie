import type { IPreparedMassModel as Prepared } from "../internal/center-of-mass/IPreparedMassModel";
import { prepareMarkBalance as internalPrepareMarkBalance } from "../internal/center-of-mass/prepareMarkBalance";
import { prepareMassModel as internalPrepareMassModel } from "../internal/center-of-mass/prepareMassModel";
import { prepareResolveBalanceOutcome as internalPrepareResolveBalanceOutcome } from "../internal/center-of-mass/prepareResolveBalanceOutcome";
import { prepareResolveCenterOfMassExtrapolate as internalPrepareResolveCenterOfMassExtrapolate } from "../internal/center-of-mass/prepareResolveCenterOfMassExtrapolate";
import { resolveCenterOfMass as internalResolveCenterOfMass } from "../internal/center-of-mass/resolveCenterOfMass";
import { resolveCenterOfMassFrequency as internalResolveCenterOfMassFrequency } from "../internal/center-of-mass/resolveCenterOfMassFrequency";
import { resolveCenterOfMassFromRig as internalResolveCenterOfMassFromRig } from "../internal/center-of-mass/resolveCenterOfMassFromRig";

/** Segment masses, posed balance and impulse recovery. */
export namespace AutoMoviePhysicsBalance {
  export const prepareMarkBalance = internalPrepareMarkBalance;
  export const prepareMassModel = internalPrepareMassModel;
  export const prepareResolveBalanceOutcome = internalPrepareResolveBalanceOutcome;
  export const prepareResolveCenterOfMassExtrapolate = internalPrepareResolveCenterOfMassExtrapolate;
  export const resolveCenterOfMass = internalResolveCenterOfMass;
  export const resolveCenterOfMassFrequency = internalResolveCenterOfMassFrequency;
  export const resolveCenterOfMassFromRig = internalResolveCenterOfMassFromRig;
  export type IPreparedMassModel = Prepared;
}
