import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshPiece,
} from "@automovie/interface";

const measureMeshPieces = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces;

/**
 * Measure an indexed soft domain's rest connectivity once, each particle its
 * own physical vertex, so every boundary cycle names particles.
 *
 * PositionBasedDynamics `TriangleModel::initMesh` builds a triangle model's
 * connectivity once from its rest mesh; the domain's owner keeps this result
 * for as long as it keeps the rest positions and indices.
 */
export function measureSoftDomainPieces(
  domain: Pick<IAutoMovieIndexedSoftCloth, "id" | "rest" | "mass" | "indices">,
): IAutoMovieMeshPiece[] {
  const vertices: number[] = domain.mass.map(
    (_, particle: number): number => particle,
  );
  return measureMeshPieces(
    {
      positions: domain.rest,
      indices: domain.indices,
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: vertices.map(
          (id: number): IAutoMovieMeshPhysicalSource => ({
            domain: domain.id,
            id,
          }),
        ),
        vertices,
      },
    },
    true,
  );
}
