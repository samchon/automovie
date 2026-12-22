import * as THREE from "three";

import type { AutoMovieRenderClothDetail } from "../../scene/geometry/AutoMovieRenderClothDetail";
import { softBodyBoundingSphere } from "../soft-surface/softBodyBoundingSphere";

/**
 * Bound each actor's shown cloth by one world sphere over its layers' surfaces.
 * An actor with no shown layer is left out, since it has nothing to project.
 */
export function measureClothActors(
  actors: readonly AutoMovieRenderClothDetail.IActor[],
  frames: readonly AutoMovieRenderClothDetail.IFrame[],
): AutoMovieRenderClothDetail.IMeasuredActor[] {
  const surfaces: Map<string, AutoMovieRenderClothDetail.IFrame["surface"]> =
    new Map();
  for (const { subject, surface } of frames)
    if (surface.bounds !== null) surfaces.set(subject, surface);
  const measured: AutoMovieRenderClothDetail.IMeasuredActor[] = [];
  for (const { actor, layers, priority } of actors) {
    const sphere: THREE.Sphere = new THREE.Sphere();
    for (const layer of layers) {
      const surface: AutoMovieRenderClothDetail.IFrame["surface"] | undefined =
        surfaces.get(layer);
      if (surface !== undefined) sphere.union(softBodyBoundingSphere(surface));
    }
    if (sphere.isEmpty()) continue;
    const { center, radius } = sphere;
    measured.push({
      actor,
      sphere: { center: { x: center.x, y: center.y, z: center.z }, radius },
      ...(priority === undefined ? {} : { priority }),
    });
  }
  return measured;
}
