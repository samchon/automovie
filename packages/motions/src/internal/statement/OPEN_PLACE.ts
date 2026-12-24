import type { IAutoMovieDirections } from "@automovie/interface";

/** No place is wanted. */
export const OPEN_PLACE: Pick<Required<IAutoMovieDirections>, "x" | "y" | "z"> = {
  x: { type: "open" },
  y: { type: "open" },
  z: { type: "open" },
};
