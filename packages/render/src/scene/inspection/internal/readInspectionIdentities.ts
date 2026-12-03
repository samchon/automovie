import type * as THREE from "three";

import { INSPECTION_IDENTITY_KEY } from "./INSPECTION_IDENTITY_KEY";

/*
 * Read the stable identity path of every object at or beneath `root`.
 *
 * The identity path is the inspection path read with each object's stable id
 * in place of the display name that replaced it: the id `buildModel` records
 * under INSPECTION_IDENTITY_KEY when a model or part carries a `name`. Every
 * other named object contributes its name, an unnamed one adds no segment and
 * the root adds none, exactly as `AutoMovieRenderInspectionPath.pathOf` reads
 * names, so the two paths agree wherever no display name hides an id.
 *
 * `aliases` maps an inspection path to the identity path of the first object,
 * in traversal order, that has the path and an identity path of its own. It
 * serves paths that carry no object, such as a mark's, which extend their
 * object's path; identifyInspectionPath reads them. An object read directly
 * uses `objects`, so two parts sharing a display name keep their own ids.
 *
 * Both are read top-down in one traversal, each object from its parent, so
 * the cost is one visit per object.
 */
export function readInspectionIdentities(
  root: THREE.Object3D,
): readInspectionIdentities.IIdentities {
  const objects: Map<THREE.Object3D, string> = new Map();
  const names: Map<THREE.Object3D, string> = new Map();
  const aliases: Map<string, string> = new Map();
  root.traverse((object: THREE.Object3D): void => {
    if (object === root) {
      objects.set(object, "");
      names.set(object, "");
      return;
    }
    const parentIdentity: string = objects.get(object.parent!)!;
    const parentName: string = names.get(object.parent!)!;
    if (object.name === "") {
      objects.set(object, parentIdentity);
      names.set(object, parentName);
      return;
    }
    const id: string | undefined = object.userData[INSPECTION_IDENTITY_KEY];
    const identity: string = join(parentIdentity, id ?? object.name);
    const path: string = join(parentName, object.name);
    objects.set(object, identity);
    names.set(object, path);
    if (identity !== path && !aliases.has(path)) aliases.set(path, identity);
  });
  return { objects, aliases };
}

export namespace readInspectionIdentities {
  /* The identity paths of one scene. */
  export interface IIdentities {
    /* The identity path of every object at or beneath the root. */
    objects: Map<THREE.Object3D, string>;

    /*
     * The identity path of the first object at each inspection path, kept only
     * where the two differ.
     */
    aliases: Map<string, string>;
  }
}

/*
 * A parent's path extended by one segment; the root's empty path adds no `/`.
 */
function join(parent: string, segment: string): string {
  return parent === "" ? segment : `${parent}/${segment}`;
}
