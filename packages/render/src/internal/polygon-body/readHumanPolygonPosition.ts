import type { IHumanPolygonTopology } from "./IHumanPolygonTopology";

/**
 * Read one existing indexed vertex in the caller's unchanged units.
 */
export function readHumanPolygonPosition(
  context: IHumanPolygonTopology,
  index: number,
): [number, number, number] {
  return [
    context.positions[3 * index]!,
    context.positions[3 * index + 1]!,
    context.positions[3 * index + 2]!,
  ];
}
