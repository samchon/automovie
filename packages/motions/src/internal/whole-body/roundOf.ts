import { AutoMovieGeometryMath } from "@automovie/geometry";

/** A place turned to the left about the upright through the origin, by so many degrees. */
export function roundOf({ x = 0, z = 0 }: { readonly x?: number; readonly z?: number }, degrees: number): { readonly x: number; readonly z: number } {
  const radians: number = AutoMovieGeometryMath.radians(degrees);
  const [cosine, sine] = [AutoMovieGeometryMath.cos(radians), AutoMovieGeometryMath.sin(radians)];
  return { x: x * cosine + z * sine, z: z * cosine - x * sine };
}
