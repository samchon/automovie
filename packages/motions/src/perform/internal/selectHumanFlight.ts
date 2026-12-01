import type { IAutoMovieMotionHumanPropFlight } from "@automovie/interface";

/*
 * The latest of a prop's flights, in film order, still displaying it at a film
 * second, of those launched at or after `since`; none when no such flight does.
 */
export function prepareSelectHumanFlight<
  Flight extends Pick<
    IAutoMovieMotionHumanPropFlight.IFlight,
    "launch" | "supersededAt"
  >,
>(
  flights: readonly Flight[],
): (t: number, since?: number) => Flight | undefined {
  return (t: number, since: number = -Infinity): Flight | undefined => {
    for (let index: number = flights.length - 1; index >= 0; --index) {
      const flight: Flight = flights[index]!;
      if (
        flight.launch <= t &&
        flight.launch >= since &&
        t <= (flight.supersededAt ?? Infinity)
      )
        return flight;
    }
    return undefined;
  };
}
