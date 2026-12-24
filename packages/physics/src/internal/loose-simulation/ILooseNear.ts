import type { ILooseContact } from "./ILooseContact";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSpot } from "./ILooseSpot";

/** A pair of solids at one second, with the points at which both touch or are near. */
export interface ILooseNear {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Metres between both, negative for a depth. */
  readonly gap: number;

  /** The points. */
  readonly contacts: readonly ILooseContact[];

  /** The corner whose side of an open surface is known, or `null` when both do not cut each other or there is no such surface. */
  readonly side: ILooseSpot | null;
}
