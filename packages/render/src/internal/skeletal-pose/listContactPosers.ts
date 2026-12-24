import type * as THREE from "three";

import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactMesh } from "./IContactMesh";
import type { IContactPoser } from "./IContactPoser";

/** Bind the skins below an object that solve contacts, correctives or strain, one poser for each. */
export function listContactPosers(object: THREE.Object3D): readonly IContactPoser[] {
  const found: IContactPoser[] = [];
  object.traverse((node: IContactMesh): void => {
    const contact: IContactPoser | undefined = node[CONTACT_BINDING]?.();
    if (contact) found.push(contact);
  });
  return found;
}
