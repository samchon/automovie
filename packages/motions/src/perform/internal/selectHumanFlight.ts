import type { IAutoMovieMotionHumanPropFlight } from "@automovie/interface";

/*
 * The latest of a prop's flights, in film order, still displaying it at a film
 * second, of those launched at or after `since`; none when no such flight does.
 */
export function selectHumanFlight(
  flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
  seconds: number,
  since: number = -Infinity,
): IAutoMovieMotionHumanPropFlight.IFlight | undefined {
  for (let index: number = flights.length - 1; index >= 0; --index) {
    const flight: IAutoMovieMotionHumanPropFlight.IFlight = flights[index]!;
    if (
      flight.launch <= seconds &&
      flight.launch >= since &&
      seconds <= (flight.supersededAt ?? Infinity)
    )
      return flight;
  }
  return undefined;
}
