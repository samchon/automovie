import {
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Give the surface of a solid as geometry of a model, in the axes of the solid.
 *
 * A flat face of a hull or of a mesh is drawn flat, so no two faces share a corner. A
 * ground is drawn in the world metres of its rule.
 *
 * @param tell Takes what the drawing misses of the solid.
 * @returns `null` when the solid has no surface at all.
 */
export function drawRigSolid(
  solid: IAutoMovieRigSolid,
  tell: (error: IAutoMovieGeometryError) => void,
): IAutoMovieGeometry | null {
  if (solid.kind === "sphere")
    return { type: "primitive", shape: { type: "sphere", radius: solid.radius } };
  if (solid.kind === "capsule" && solid.halfLength === 0)
    return { type: "primitive", shape: { type: "sphere", radius: solid.radius } };
  if (solid.kind === "capsule" || solid.kind === "cylinder")
    return { type: "primitive", shape: { type: solid.kind, radius: solid.radius, height: 2 * solid.halfLength } };
  if (solid.kind === "box") {
    const { x, y, z }: IAutoMovieVector3 = solid.halfExtents;
    return {
      type: "primitive",
      shape: { type: "box", width: 2 * x, height: 2 * y, depth: 2 * z },
    };
  }
  if (solid.kind === "terrain") {
    const { rule, boundary, holes } = solid.ground;
    const drawn = AutoMovieGeometryPrimitiveMeshingOperations.tessellateSurface(
      {
        id: solid.id,
        kind: "ground",
        polygon: lay(boundary),
        holes: holes.map(lay),
        height: rule,
      },
    );
    if (!drawn.success) drawn.errors.forEach(tell);
    return drawn.value === null
      ? null
      : { type: "mesh", mesh: { ...drawn.value, uvs: null, skin: null } };
  }

  const positions: number[] = [];
  if (solid.kind === "mesh")
    for (const corner of solid.indices)
      positions.push(...solid.positions.subarray(3 * corner, 3 * corner + 3));
  else
    for (
      const { loop } of
      (solid.hull ??
      AutoMovieGeometryPhysicalHullFaces.build(solid.points, false)).faces
    )
      for (let i: number = 1; i + 1 < loop.length; ++i)
        for (const { x, y, z } of [loop[0]!, loop[i]!, loop[i + 1]!])
          positions.push(x, y, z);
  if (positions.length === 0) {
    tell({
      domain: "geometry",
      kind: "mesh",
      severity: "error",
      path: `$input.rig.links[].solids["${solid.id}"]`,
      value: solid.id,
      expected: "A solid with a surface",
      reason: `The solid "${solid.id}" has no face, so it is left out of the picture.`,
      fix: "Give points that do not all lie in one plane, or a mesh with triangles.",
    });
    return null;
  }
  // Without shared corners, the normals that are derived from them are those of the faces.
  return {
    type: "mesh",
    mesh: { positions, normals: null, uvs: null, indices: null, skin: null },
  };
}

function lay(
  ring: readonly IAutoMovieEnvironmentPlanPoint[],
): IAutoMovieVector3[] {
  return ring.map(({ x, z }): IAutoMovieVector3 => ({ x, y: 0, z }));
}
