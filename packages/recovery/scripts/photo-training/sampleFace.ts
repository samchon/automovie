import { FACE_SPANS } from "../../src/internal/photo-runtime/face-fit/FACE_SPANS";
import type { IFaceSiteTable } from "../../src/internal/photo-runtime/face-fit/IFaceSiteTable";
import type { IPoint } from "../../src/internal/photo-runtime/face-fit/IPoint";
import type { IProjection } from "../../src/internal/photo-runtime/face-fit/IProjection";
import { faceProjection } from "../../src/internal/photo-runtime/face-fit/faceProjection";
import { readFaceSites } from "../../src/internal/photo-runtime/face-fit/readFaceSites";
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
    (i: number): IPoint => {
      const offset: number = 3 * i;
      if (!Number.isSafeInteger(i) || i < 0 || offset + 2 >= vertices.length)
        throw new Error("Degenerate face landmarks.");
      return { x: vertices[offset]!, y: vertices[offset + 2]!, depth: vertices[offset + 1]! };
    },
  );
  const projection: IProjection | null = faceProjection(FACE_SPANS, sites);
  const spatial: IProjection | null = faceProjection(FACE_SPANS, sites, true);
  if (!projection || !spatial) throw new Error("Degenerate face landmarks.");
  return { projection, lengths: spatial.spans };
}
