import type {
  IAutoMovieStagingNumber,
  IAutoMovieStagingRotation,
} from "@automovie/interface";

import { LEVEL } from "./LEVEL";

/** A turn about one axis, degrees by the right-hand rule. */
export function turnedBy(
  axis: "x" | "y" | "z",
  degrees: IAutoMovieStagingNumber,
): IAutoMovieStagingRotation {
  return { ...LEVEL, turns: [{ axis, degrees }] };
}
