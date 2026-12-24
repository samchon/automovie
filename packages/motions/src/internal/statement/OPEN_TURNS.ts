import type { IAutoMovieDirections } from "@automovie/interface";

/** No attitude is wanted. */
export const OPEN_TURNS: Pick<Required<IAutoMovieDirections>, "turnX" | "turnY" | "turnZ"> = {
  turnX: { type: "open" },
  turnY: { type: "open" },
  turnZ: { type: "open" },
};
