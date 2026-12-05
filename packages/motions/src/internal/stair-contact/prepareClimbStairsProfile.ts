import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanClimbStairsFlight } from "@automovie/interface";

import {
  prepareClimbStairsFlightSurface,
} from "./prepareClimbStairsFlightSurface";

/**
 * Prepare the stepped clearance profile a swinging sole point must clear.
 * Parameter stairs: The fixed flight in its starting floor frame.
 * Parameter near: The distance either side of a nosing that receives clearance,
 * metres.
 * Parameter clearance: The sole point's required height above that nosing, metres.
 * Returns: The same required surface height at each forward coordinate, metres.
 */
export function prepareClimbStairsProfile(
  stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  near: number,
  clearance: number,
): (z: number) => number {
  const surface: (z: number) => number =
    prepareClimbStairsFlightSurface(stairs);
  const edges: IClimbStairsProfileEdge[] = Array.from(
    { length: stairs.count },
    (_: unknown, i: number): IClimbStairsProfileEdge => {
      const z: number = stairs.first + i * stairs.tread;
      return {
        z,
        height: Math.max(surface(z - 0.001), surface(z + 0.001)) + clearance,
      };
    },
  );
  const passed: (z: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      edges.length,
      (index: number): number => edges[index]!.z + near,
    );
  return (z: number): number => {
    let height: number = surface(z);
    // The nosing just passed is judged by its own distance below.
    for (let i: number = Math.max(0, passed(z) - 1); i < edges.length; i++) {
      const edge: IClimbStairsProfileEdge = edges[i]!;
      if (Math.abs(z - edge.z) <= near) height = Math.max(height, edge.height);
      else if (edge.z > z) break;
    }
    return height;
  };
}

/**
 * A nosing: where it lies along the flight and the height asked over it,
 * metres.
 */
interface IClimbStairsProfileEdge {
  z: number;
  height: number;
}
