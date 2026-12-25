import type { AutoMovieHumanModel } from "@automovie/human";
import type * as THREE from "three";

import { bindCollisionJointedBody } from "../collision-inspection/bindCollisionJointedBody";

/** Bind the profile's admitted pairs to this instance's own Three objects. */
export function declareHumanPolygonBody(
  root: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Object3D>,
  contacts: AutoMovieHumanModel.IPolygonContacts,
): void {
  function part(id: string): THREE.Object3D {
    const object: THREE.Object3D | undefined = parts.get(id);
    if (object === undefined)
      throw new Error(`Missing polygon contact part "${id}"`);
    return object;
  }
  bindCollisionJointedBody(root, {
    parts: [...parts.values()],
    exclusions: contacts.exclusions.map((
      [a, b],
    ): [THREE.Object3D, THREE.Object3D] =>
      [part(a), part(b)]),
    give: contacts.give,
  });
}
