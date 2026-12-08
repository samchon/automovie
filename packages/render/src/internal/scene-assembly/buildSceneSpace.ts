import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieSpace,
  IAutoMovieTessellation,
} from "@automovie/interface";
import * as THREE from "three";

import { SPACE_GROUP_NAME } from "./SPACE_GROUP_NAME";
import { writeTessellationGeometry } from "./writeTessellationGeometry";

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
export function buildSceneSpace(space: IAutoMovieSpace): THREE.Group {
  const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
  group.name = SPACE_GROUP_NAME;
  for (const surface of space.surfaces) {
    // A footprint that encloses no area tessellates to nothing and draws no
    // mesh.
    const tessellation: IAutoMovieTessellation | null =
      AutoMovieEngineGeometry.tessellateSurface(surface);
    if (tessellation === null) continue;
    const geometry: THREE.BufferGeometry = writeTessellationGeometry(
      new THREE.BufferGeometry(),
      tessellation,
    );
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
