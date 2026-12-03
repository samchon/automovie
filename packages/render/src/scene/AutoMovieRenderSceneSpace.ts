import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTessellation,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSpaceGroupName } from "./AutoMovieRenderSpaceGroupName";

/** Public operations for structural scene space geometry. */
export namespace AutoMovieRenderSceneSpace {
  /**
   * Build the structural ground of a space as one `Mesh` per standable surface,
   * grouped under `AutoMovieRenderSpaceGroupName`. Opaque authored surface colors are used
   * for beauty rendering; uncolored supports write neither color nor depth.
   * The meshes remain ordinary structural geometry for guide passes.
   *
   * Degenerate footprints contribute no mesh. Heightfield triangles use the
   * grounding height at their vertices; within a twisted bilinear cell they
   * approximate, rather than reproduce, the interior height rule.
   */
  export function buildObject(space: IAutoMovieSpace): THREE.Group {
    const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
    group.name = AutoMovieRenderSpaceGroupName;
    for (const surface of space.surfaces) {
      const geometry: THREE.BufferGeometry<
        THREE.NormalBufferAttributes,
        THREE.BufferGeometryEventMap
      > | null = buildSurfaceGeometry(surface);
      if (geometry === null) continue;
      const mesh: THREE.Mesh<
        THREE.BufferGeometry<
          THREE.NormalBufferAttributes,
          THREE.BufferGeometryEventMap
        >,
        THREE.MeshBasicMaterial,
        THREE.Object3DEventMap
      > = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial(
          surface.color === undefined
            ? { colorWrite: false, depthWrite: false }
            : {
                color: new THREE.Color(
                  surface.color.r,
                  surface.color.g,
                  surface.color.b,
                ),
              },
        ),
      );
      mesh.name = surface.id;
      group.add(mesh);
    }
    return group;
  }
}

/*
 * One surface footprint as a triangulated planar patch, or `null` when the
 * footprint encloses no area.
 */
function buildSurfaceGeometry(
  surface: IAutoMovieSurface,
): THREE.BufferGeometry | null {
  const mesh: IAutoMovieTessellation | null =
    AutoMovieEngineGeometry.tessellateSurface(surface);
  if (mesh === null) return null;
  const geometry: THREE.BufferGeometry<
    THREE.NormalBufferAttributes,
    THREE.BufferGeometryEventMap
  > = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(mesh.positions, 3),
  );
  geometry.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(mesh.normals, 3),
  );
  geometry.setIndex(mesh.indices);
  return geometry;
}
