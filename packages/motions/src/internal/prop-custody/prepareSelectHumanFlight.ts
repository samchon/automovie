import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanPropFlight } from "@automovie/interface";

/**
 * Read the last flight in film order still displaying the prop.
 *
 * The launch second is inclusive and the superseding second is exclusive.
 * Reads exclude flights launched before `since`. Set `settled` after the
 * sweep finishes appending flights. An ordered, disjoint history needs only
 * the flight at the last launch at or before the sample.
 */
export function prepareSelectHumanFlight<
  Flight extends Pick<
    IAutoMovieMotionHumanPropFlight.IFlight,
    "launch" | "supersededAt"
  >,
>(
  flights: readonly Flight[],
  settled: boolean = false,
): (t: number, since?: number) => Flight | undefined {
  function visible(flight: Flight, t: number, since: number): boolean {
    return (
      flight.launch <= t &&
      flight.launch >= since &&
      t < (flight.supersededAt ?? Infinity)
    );
  }
  if (
    settled &&
    flights.length > 1 &&
    flights.every((flight: Flight, index: number): boolean => {
      const earlier: Flight | undefined = flights[index - 1];
      return (
        earlier === undefined ||
        (earlier.launch <= flight.launch &&
          (earlier.supersededAt ?? Infinity) <= flight.launch)
      );
    })
  ) {
    const firstFuture: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        flights.length,
        (index: number): number => flights[index]!.launch,
      );
    return (t: number, since: number = -Infinity): Flight | undefined => {
      const flight: Flight | undefined = flights[firstFuture(t) - 1];
      return flight !== undefined && visible(flight, t, since)
        ? flight
        : undefined;
    };
  }
  return (t: number, since: number = -Infinity): Flight | undefined => {
    for (let index: number = flights.length - 1; index >= 0; --index) {
      const flight: Flight = flights[index]!;
      if (visible(flight, t, since)) return flight;
    }
    return undefined;
  };
}
