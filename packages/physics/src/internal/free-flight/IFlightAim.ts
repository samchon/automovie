import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightTime } from "./IFlightTime";

/** The begin that the wishes of a flight ask for. */
export interface IFlightAim extends Pick<
  AutoMoviePhysicsFlight.IFlight,
  "chosen" | "sensitivity"
> {
  /** Place, attitude, speed and turning of the centre of mass, as {@link STATE} says. */
  readonly state: Float64Array;

  /** Seconds after the begin at which it gets to its last place, or `null` without one. */
  readonly arrival: number | null;

  /** The times in which it can get there. `null` when its second is given. */
  readonly time: IFlightTime | null;

  /** Numbers of the statements that decided the speed and the turning. */
  readonly decides: { readonly speed: readonly number[]; readonly turning: readonly number[] };
}
