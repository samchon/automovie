import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Rotate the source's Y-up decimetres into right-handed Z-up metres. */
export function appendMetres(out: number[], row: string[]): void {
  function coordinate(token: string | undefined): number {
    if (!token || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(token))
      throw new Error("Expected finite HM08 coordinates.");
    const value = Number(token);
    // Detect overflow converting an OBJ or target decimal to binary64.
    if (AutoMovieGeometryMath.overflowsBinary64(value))
      throw new Error("Expected finite HM08 coordinates.");
    return value;
  }
  const x = coordinate(row[1]);
  const y = coordinate(row[2]);
  const z = coordinate(row[3]);
  out.push(x / 10, -z / 10, y / 10);
}
