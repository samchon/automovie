import type { ILooseContact } from "./ILooseContact";
import type { ILooseMeet } from "./ILooseMeet";

/** A pair of solids at one second, with the points at which both touch or are near. */
export interface ILooseNear {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Metres between both, negative for a depth. */
  readonly gap: number;

  /** The points. */
  readonly contacts: readonly ILooseContact[];
}
