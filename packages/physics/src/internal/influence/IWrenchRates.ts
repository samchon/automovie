import type { IRates } from "./IRates";

/** How fast what a law does to one link can change over a time. */
export interface IWrenchRates {
  /** The force, newtons. */
  readonly force: IRates;

  /** The moment about the origin of the link, newton metres. */
  readonly moment: IRates;
}
