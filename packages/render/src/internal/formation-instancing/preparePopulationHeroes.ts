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
          },
        ];
  });
  const sphere: THREE.Sphere = new THREE.Sphere();
  return (motion, frustum, sources): number => {
    let shown: number = 0;
    for (const { actor, object, visual, source, place } of placed) {
      const { translation, rotation, scale }: IAutoMovieTransform = place(
        sources?.get(actor) ?? source,
        motion,
      );
      object.position.copy(translation);
      object.quaternion.copy(rotation);
      object.scale.copy(scale);
      object.updateMatrixWorld(true);
      visual.getWorldPosition(sphere.center);
      sphere.radius = projectionRadius * populationStretch(visual.matrixWorld.elements);
      object.visible = frustum.intersectsSphere(sphere);
      if (object.visible) ++shown;
    }
    return shown;
  };
}
