import type { IHumanLimbKey } from "../IHumanLimbKey";

/** A fit seed, with its wrist in key coordinates for a material contact. */
export type FittedHumanLimbKey = NonNullable<IHumanLimbKey["fitted"]> & ILimbSwivelContinuation;

/** Continuation of a fitted limb at a neighboring swivel. */
interface ILimbSwivelContinuation {
  /** Refit a straight key toward its neighbours' swivel, in degrees. */
  continueSwivel?: (swivel: number) => FittedHumanLimbKey;
}
