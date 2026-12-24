import { FACE_SPANS } from "../photo-runtime/face-fit/FACE_SPANS";
import type { IFaceSiteTable } from "../photo-runtime/face-fit/IFaceSiteTable";
import type { IPoint } from "../photo-runtime/face-fit/IPoint";
import type { IProjection } from "../photo-runtime/face-fit/IProjection";
import { faceProjection } from "../photo-runtime/face-fit/faceProjection";
import { readFaceSites } from "../photo-runtime/face-fit/readFaceSites";
import type { IFaceSample } from "./IFaceSample";

/**
 * Measure a synthetic face in its front view and in space.
 *
 * The vertices are packed XYZ in metres with Z up. Project orthographically
 * along Y, retaining Y only when computing the labels.
 *
 * @param table The vertices that hold each site on this mesh.
 */
export function sampleFace(
  vertices: Float64Array,
  table: IFaceSiteTable,
): IFaceSample {
  const sites: Record<string, IPoint> = readFaceSites(
    table,
    (i: number): IPoint => ({
      x: vertices[3 * i]!,
      y: vertices[3 * i + 2]!,
      depth: vertices[3 * i + 1]!,
    }),
  );
  const projection: IProjection | null = faceProjection(FACE_SPANS, sites);
  const spatial: IProjection | null = faceProjection(FACE_SPANS, sites, true);
  if (!projection || !spatial) throw new Error("Degenerate face landmarks.");
  return { projection, lengths: spatial.spans };
}
