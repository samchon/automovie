import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether a decoded value is exactly a vector of three numbers, with no other
 * key.
 */
export function isVector(value: unknown): value is IAutoMovieVector3 {
  if (value === null || typeof value !== "object") return false;
  const { x, y, z, ...extra }: Partial<Record<"x" | "y" | "z", unknown>> =
    value;
  return (
    Object.keys(extra).length === 0 &&
    typeof x === "number" &&
    typeof y === "number" &&
    typeof z === "number"
  );
}
