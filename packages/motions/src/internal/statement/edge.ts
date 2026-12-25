import type { IAutoMovieInstantEdge } from "@automovie/interface";

/** The begin or the end of a statement that lasts. */
export function edge(
  statement: string,
  side: "begin" | "end",
  later?: number,
): IAutoMovieInstantEdge {
  return {
    type: "edge",
    statement,
    side,
    ...(later === undefined ? {} : { later }),
  };
}
