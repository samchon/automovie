import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";

/** The begin that the wishes of a flight ask for. */
export interface IFlightAim extends Pick<
  AutoMoviePhysicsFlight.IFlight,
  "chosen"
> {
  /** Place, attitude, speed and turning of the centre of mass, as {@link STATE} says. */
  readonly state: Float64Array;

  /** Radians per second at which the axis of its turning is itself turned. */
  readonly sway: readonly [number, number, number];

  /** The free flight from that begin as far as it was followed under forces that change, or `null`. */
  readonly ways: readonly IFlightWay[] | null;

  /** On a miss, timing must exclude a closer pass on both sides, up to the end searched. */
  readonly nearest?: {
    readonly distance: number;
    readonly searched: readonly IFlightWay[];
    /** End of a remaining interval excluded by an outward projection. */
    readonly through?: number | undefined;
  } | undefined;

  /** Findings of the forces along that flight. They count only where the body takes this begin. */
  readonly strains: IFindingReport;

  /** How far the begin misses what it is aimed at, as a multiple of `distance` or `angle`. Up to 1 the aim is met. */
  readonly miss: number;

  /** Seconds after the begin at which it gets to its last place, or `null` without one. */
  readonly arrival: number | null;

  /** The times in which it can get there. `null` when its second is given. */
  readonly time: IFlightTime | null;

  /** Numbers of the statements that decided the speed and the turning. */
  readonly decides: { readonly speed: readonly number[]; readonly turning: readonly number[] };
}
