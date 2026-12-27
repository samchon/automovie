import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoPart } from "../../photo/IPhotoPart";
import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IPhotoPartSpan } from "./IPhotoPartSpan";
import type { IPhotoPartTurn } from "./IPhotoPartTurn";

/** Find the ends of a span and undo the shortening of its direction. */
export function projectPhotoPartSpan(
  span: Pick<IPhotoPart.ISpan, "from" | "to" | "direction">,
  rotation: IPhotoPartTurn["rotation"] | null,
  places: ReadonlyMap<string, IPhotoFacePoint>,
): IPhotoPartSpan {
  const length: number = AutoMovieGeometryMath.hypot(
    span.direction[0],
    span.direction[1],
    span.direction[2],
  );
  const [x, y, z]: number[] = span.direction.map(
    (value: number): number => value / length,
  );
  const degrees: number = 180 / Math.PI;
  const lean: number =
    AutoMovieGeometryMath.atan2(
      Math.abs(z!),
      AutoMovieGeometryMath.hypot(x!, y!),
    ) * degrees;
  if (rotation === null)
    return { pixels: null, foreshortening: 0, tilt: null, lean };
  const [u, v, w]: number[] = rotation.map(
    (row: readonly number[]): number => row[0]! * x! + row[1]! * y! + row[2]! * z!,
  );
  const foreshortening: number = Math.min(
    1,
    AutoMovieGeometryMath.hypot(u!, v!),
  );
  const tilt: number =
    AutoMovieGeometryMath.atan2(Math.abs(w!), foreshortening) * degrees;
  function farthest(
    names: readonly string[],
    side: number,
  ): IPhotoFacePoint | null {
    let best: IPhotoFacePoint | null = null;
    let extent: number = -Infinity;
    for (const name of names) {
      const point: IPhotoFacePoint | undefined = places.get(name);
      if (!point) return null;
      // Photo rows run down.
      const along: number = side * (point.x * u! - point.y * v!);
      if (best === null || along > extent) {
        extent = along;
        best = point;
      }
    }
    return best;
  }
  const from: IPhotoFacePoint | null = farthest(span.from, -1);
  const to: IPhotoFacePoint | null = farthest(span.to, 1);
  const pixels = from && to && foreshortening > 0
    ? AutoMovieGeometryMath.hypot(to.x - from.x, to.y - from.y) / foreshortening
    : null;
  // Plain positive acceptance rejects a missing end, a direction toward the camera and overflow.
  return {
    pixels: pixels !== null && pixels >= 0 && pixels < Infinity ? pixels : null,
    foreshortening,
    tilt,
    lean,
  };
}
