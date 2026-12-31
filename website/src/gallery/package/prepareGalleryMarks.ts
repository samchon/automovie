import { AutoMovieGeometryAffordanceMarks } from "@automovie/geometry";
import * as THREE from "three";

import type { GalleryCatalogue } from "./GalleryCatalogue";

/** Prepare the displayed labels and marks together with the box used to frame them. */
export function prepareGalleryMarks(
  archetype: Pick<GalleryCatalogue.Model, "affordances">,
  object: THREE.Object3D,
  visible: boolean,
) {
  const affordances = visible ? archetype.affordances : [];
  if (affordances.length === 0)
    return { bounds: undefined, marks: [], anchors: [] };
  const bounds = new THREE.Box3().setFromObject(object);
  return {
    bounds,
    marks: AutoMovieGeometryAffordanceMarks.of({
      path: "subject",
      affordances,
      bounds,
    }),
    anchors: affordances.map(({ id, frame }) => ({
      id,
      at: new THREE.Vector3(
        frame.translation.x,
        frame.translation.y,
        frame.translation.z,
      ),
    })),
  };
}
