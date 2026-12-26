import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { ILooseMeet } from "./ILooseMeet";

/** A pair of solids at one second with the distance between both alone. */
export interface ILooseGap {
  /** The pair. */
  readonly meet: ILooseMeet;

  /** Metres between both, negative for a depth. */
  readonly gap: number;

  /** The nearest points and the direction in which both part soonest. */
  readonly reading: AutoMoviePhysicsClearanceReading.IReading;
}
