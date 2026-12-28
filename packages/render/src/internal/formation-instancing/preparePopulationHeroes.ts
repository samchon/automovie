import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import { objectTransform } from "../scene-assembly/objectTransform";
import { populationStretch } from "./populationStretch";

/**
 * Prepare the heroes of a population that have an object of the host. Each moves
 * with the population from where its node is authored and hides outside the
 * picture. The answer is how many are shown.
 */
export function preparePopulationHeroes({
  population: { heroes, anchor, facingDeg, projectionRadius },
  heroObjects,
  heroVisualObjects,
}: IAutoMovieRenderBuildPopulationProps): (
  motion: IAutoMovieFormationMotionState,
  frustum: THREE.Frustum,
  sources?: ReadonlyMap<string, IAutoMovieTransform>,
) => number {
  const placed = heroes.flatMap(({ actor, transform }) => {
    const object: THREE.Object3D | undefined = heroObjects?.get(actor);
    return object === undefined
      ? []
      : [
          {
            actor,
            object,
            visual: heroVisualObjects?.get(actor) ?? object,
            source: objectTransform(object),
            place:
              AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransform(
                transform,
                anchor,
                facingDeg,
              ),
            hasLast: false,
            tx: 0,
            ty: 0,
            tz: 0,
            rx: 0,
            ry: 0,
            rz: 0,
            rw: 1,
            sx: 1,
            sy: 1,
            sz: 1,
          },
        ];
  });
  const sphere: THREE.Sphere = new THREE.Sphere();
  return (motion, frustum, sources): number => {
    let shown: number = 0;
    for (const entry of placed) {
      const { actor, object, visual, source, place } = entry;
      const { translation, rotation, scale }: IAutoMovieTransform = place(
        sources?.get(actor) ?? source,
        motion,
      );
      if (
        !entry.hasLast ||
        !Object.is(entry.tx, translation.x) ||
        !Object.is(entry.ty, translation.y) ||
        !Object.is(entry.tz, translation.z) ||
        !Object.is(entry.rx, rotation.x) ||
        !Object.is(entry.ry, rotation.y) ||
        !Object.is(entry.rz, rotation.z) ||
        !Object.is(entry.rw, rotation.w) ||
        !Object.is(entry.sx, scale.x) ||
        !Object.is(entry.sy, scale.y) ||
        !Object.is(entry.sz, scale.z)
      ) {
        entry.hasLast = true;
        entry.tx = translation.x;
        entry.ty = translation.y;
        entry.tz = translation.z;
        entry.rx = rotation.x;
        entry.ry = rotation.y;
        entry.rz = rotation.z;
        entry.rw = rotation.w;
        entry.sx = scale.x;
        entry.sy = scale.y;
        entry.sz = scale.z;
        object.position.copy(translation);
        object.quaternion.copy(rotation);
        object.scale.copy(scale);
        object.updateMatrixWorld(true);
      }
      visual.getWorldPosition(sphere.center);
      sphere.radius = projectionRadius * populationStretch(visual.matrixWorld.elements);
      object.visible = frustum.intersectsSphere(sphere);
      if (object.visible) ++shown;
    }
    return shown;
  };
}
