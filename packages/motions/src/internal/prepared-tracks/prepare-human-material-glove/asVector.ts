import type { IAutoMovieVector3 } from "@automovie/interface";

export function asVector(
  angles: readonly [number, number, number] | undefined,
): IAutoMovieVector3 {
  const [x, y, z] = angles ?? [0, 0, 0];
  return { x, y, z };
}
