import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanUnseatFlightFlight } from "./IHumanUnseatFlightFlight";
import { preparePosition } from "./preparePosition";
import { HUMAN_UNSEAT_FLIGHT_FRICTION } from "./HUMAN_UNSEAT_FLIGHT_FRICTION";

/**
 * The root at a second after the release: flying until the landing, then
 * sliding to a stop.
 * Parameter flight: The flight.
 * Returns: A reader of seconds from the release, giving world metres.
 */
export function prepareHumanUnseatFlightAt(
  flight: IHumanUnseatFlightFlight,
): (t: number) => IAutoMovieVector3 {
  const flying: (t: number) => IAutoMovieVector3 = preparePosition(
    flight.origin,
    flight.velocity,
    flight.push,
  );
  const speed: number = AutoMovieEngineVector3.length(flight.slide);
  return (t: number): IAutoMovieVector3 => {
    if (t <= flight.land) return flying(Math.max(0, t));
    const s: number = Math.min(flight.stop, t - flight.land);
    if (speed < 1e-9) return flight.landed;
    const run: number =
      speed * s - 0.5 * HUMAN_UNSEAT_FLIGHT_FRICTION * AutoMovieEngineGravity.STANDARD * s * s;
    return AutoMovieEngineVector3.add(
      flight.landed,
      AutoMovieEngineVector3.scale(flight.slide, run / speed),
    );
  };
}
