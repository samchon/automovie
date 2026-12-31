import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import { objectTransform } from "../scene-assembly/objectTransform";
import { heroStandsAt } from "./heroStandsAt";
import { populationStretch } from "./populationStretch";

/**
 * Prepare the heroes of a population that have an object of the host. Each moves
 * with the population from where its node is authored and hides outside the
 * picture and outside the time in which it replaces its slot. The answer is how
 * many are shown at second `t`.
 */
export function preparePopulationHeroes({
  population: { heroes, anchor, facingDeg, projectionRadius },
  heroObjects,
  heroVisualObjects,
}: IAutoMovieRenderBuildPopulationProps): (
  motion: IAutoMovieFormationMotionState,
  frustum: THREE.Frustum,
  sources?: ReadonlyMap<string, IAutoMovieTransform>,
  t?: number,
) => number {
  const placed = heroes.flatMap((hero) => {
    const { actor } = hero;
    const object: THREE.Object3D | undefined = heroObjects?.get(actor);
    return object === undefined
      ? []
      : [
          {
            hero,
            actor,
            object,
            visual: heroVisualObjects?.get(actor) ?? object,
            source: objectTransform(object),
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
  const compose =
    AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransforms(
      placed.map(({ hero }) => hero.transform),
      anchor,
      facingDeg,
    );
  const sphere: THREE.Sphere = new THREE.Sphere();
  return (motion, frustum, sources, t = 0): number => {
    let shown: number = 0;
    // The heroes share the turned frame of this picture.
    let place: ReturnType<typeof compose> | undefined;
    for (const [index, entry] of placed.entries()) {
      const { hero, actor, object, visual, source } = entry;
      if (!heroStandsAt(hero, t)) {
        object.visible = false;
        continue;
      }
      place ??= compose(motion);
      const { translation, rotation, scale }: IAutoMovieTransform = place(
        index,
        sources?.get(actor) ?? source,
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
