import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEnginePoint } from "../../../photo/runtime/structures/IPhotoEnginePoint";
import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";
import type { IPhotoInstancePoint } from "../../../photo/runtime/structures/IPhotoInstancePoint";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import type { IPhotoSize } from "../photo-image/IPhotoSize";

/**
 * Carry one engine finding from the image it read onto the photo.
 *
 * An engine reports image edges: x = 0 is the left side of the first column
 * it read. The photo's edge coordinate is left + x · scaleX with scaleX photo
 * columns per column read, and its pixel centre is one half less; rows alike.
 *
 * Where the detector's description names points, exactly those are kept, in
 * its order. Otherwise every point stays in the engine's order under its own
 * name, or its index when it has none.
 *
 * @param spec The detector.
 * @param raw The finding.
 * @param region The region that was read.
 * @param size The size at which it was read.
 * @returns The instance at the photo's pixel centres, or a failure when a
 * described point is absent or its pixel position overflows.
 */
export function readPhotoInstance(
  spec: IPhotoDetectorSpec,
  raw: IPhotoEngineInstance,
  region: IPhotoRegion,
  size: IPhotoSize,
): IPhotoDetectorResult<IPhotoInstance> {
  const scaleX: number = region.width / size.width;
  const scaleY: number = region.height / size.height;
  const named: [string, number][] = spec.points
    ? Object.entries(spec.points)
    : raw.points.map(
        ({ name }: IPhotoEnginePoint, i: number): [string, number] => [
          name ?? String(i),
          i,
        ],
      );
  const points: IPhotoInstancePoint[] = [];
  for (const [name, index] of named) {
    const point: IPhotoEnginePoint | undefined = raw.points[index];
    const x = point && region.left + point.x * scaleX - 0.5;
    const y = point && region.top + point.y * scaleY - 0.5;
    // Detect overflow mapping detector coordinates back to the original pixel centres.
    if (!point || x === undefined || y === undefined ||
      AutoMovieGeometryMath.overflowsBinary64(x) || AutoMovieGeometryMath.overflowsBinary64(y))
      return {
        success: false,
        reason: "detector",
        message: `The ${spec.id} detector gave no point ${index} for ${name}`,
      };
    points.push({
      name,
      x,
      y,
      confidence: point.confidence,
    });
  }
  return {
    success: true,
    value: {
      detector: spec.id,
      score: raw.score,
      region,
      scaleX,
      scaleY,
      points,
      silhouette: raw.mask && {
        width: raw.mask.width,
        height: raw.mask.height,
        left: region.left,
        top: region.top,
        scaleX: region.width / raw.mask.width,
        scaleY: region.height / raw.mask.height,
        probabilities: raw.mask.probabilities,
      },
    },
  };
}
