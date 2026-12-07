import type {
  IAutoMovieMotionHumanClimbStairsFlight,
} from "@automovie/interface";

/**
 * The flight's surface height under a point, in the performer's floor frame
 * at the start (`z` forward from the toes' middle).
 * Parameter flight: The fixed resolved stair geometry in its own floor frame.
 * Returns: The height of the floor, tread or landing at a forward local z,
 * metres.
 */
export function prepareClimbStairsFlightSurface(
  flight: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
): (z: number) => number {
  const sign: number = flight.direction === "up" ? 1 : -1;
  const first: number = flight.first;
  const count: number = flight.count;
  const tread: number = flight.tread;
  const riser: number = flight.riser;
  return (z: number): number => {
    if (z < first) return 0;
    const index: number = Math.min(count, Math.floor((z - first) / tread) + 1);
    return sign * index * riser;
  };
}
