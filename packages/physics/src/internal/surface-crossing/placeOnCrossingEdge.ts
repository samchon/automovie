import type { ICrossingPart } from "./ICrossingPart";

/** The point of an edge at a share of the way from its lower to its higher vertex. */
export function placeOnCrossingEdge(
  { edges, positions }: ICrossingPart,
  edge: number,
  share: number,
): [number, number, number] {
  const from: number = 3 * edges[2 * edge]!;
  const to: number = 3 * edges[2 * edge + 1]!;
  const rest = 1 - share;
  return [
    positions[from]! * rest + positions[to]! * share,
    positions[from + 1]! * rest + positions[to + 1]! * share,
    positions[from + 2]! * rest + positions[to + 2]! * share,
  ];
}
