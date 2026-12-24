import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import type {
  IAutoMovieSpace,
  IAutoMovieSurface,
} from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import { SPACE_GROUP_NAME } from "./SPACE_GROUP_NAME";
import { writeTessellationGeometry } from "./writeTessellationGeometry";

/**
 * Build the structural ground of a space as one `Mesh` per standable surface,
 * grouped under `AutoMovieRenderSpaceGroupName`. Opaque authored surface colors are used
 * for beauty rendering; uncolored supports write neither color nor depth.
 * The meshes remain ordinary structural geometry for guide passes, and take
 * no part in shadows wherever they hang.
 *
 * Degenerate footprints contribute no mesh. What a surface misses of its rule or its
 * footprint is a fault of the group. Heightfield triangles use the
 * grounding height at their vertices; within a twisted bilinear cell they
 * approximate, rather than reproduce, the interior height rule.
 */
export function buildSceneSpace(space: IAutoMovieSpace): THREE.Group {
  const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
  group.name = SPACE_GROUP_NAME;
  const drawn: ReturnType<typeof AutoMovieGeometryPrimitiveMeshingOperations.tessellateSpace> =
    AutoMovieGeometryPrimitiveMeshingOperations.tessellateSpace(space);
  space.surfaces.forEach((surface: IAutoMovieSurface, i: number): void => {
    // A footprint that encloses no area tessellates to nothing and draws no
    // mesh.
    const result: (typeof drawn)[number] = drawn[i]!;
    if (!result.success)
      setDrawFault(group, {
        code: "ground-differs",
        about: surface.id,
        message: `The surface "${surface.id}": ${result.errors.map(({ reason }): string => reason).join(" ")}`,
      });
    if (result.value === null) return;
    const geometry: THREE.BufferGeometry = writeTessellationGeometry(
      new THREE.BufferGeometry(),
      result.value,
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
    fixShadowRole(mesh, { cast: false, receive: false });
    group.add(mesh);
  });
  return group;
}
