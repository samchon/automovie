import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { ASSEMBLY } from "./ASSEMBLY";
import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import type { IAssemblyRecord } from "./IAssemblyRecord";
import { buildCollisionAssemblySource } from "./buildCollisionAssemblySource";
import { readAssemblyContacts } from "./readAssemblyContacts";

/** Read built contacts by ordered part UUID after admitting assembly groups. */
export function readCollisionAssemblyContacts(
  root: THREE.Object3D,
): ReadonlySet<string> | undefined {
  const record: IAssemblyRecord | undefined = root.userData[ASSEMBLY];
  if (record === undefined) return undefined;
  const contacts: ReadonlySet<string> | undefined = record[ASSEMBLY_CONTACTS];
  if (contacts !== undefined) return contacts;
  const built: AutoMovieRenderCollisionSource.IAssemblyBuilt | undefined = buildCollisionAssemblySource(
    root,
  );
  return built === undefined ? undefined : readAssemblyContacts(built);
}
