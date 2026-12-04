import * as THREE from "three";
import { readAssemblyContacts } from "./readAssemblyContacts";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { ASSEMBLY } from "./ASSEMBLY";
import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import { buildCollisionAssemblySource } from "./buildCollisionAssemblySource";
import type { IAssemblyPart } from "./IAssemblyPart";

/**
 * Read the built contact pairs after `assemblyGroups` admits this root.
 *
 * @param root A model whose built members are still under it.
 * @returns Touching pairs by ordered part UUID, joined with `|`.
 */
export function readCollisionAssemblyContacts(
  root: THREE.Object3D,
): ReadonlySet<string> | undefined {
  const record: IAssemblyRecord | undefined = root.userData[ASSEMBLY];
  if (record === undefined) return undefined;
  const contacts: ReadonlySet<string> | undefined = record[ASSEMBLY_CONTACTS];
  if (contacts !== undefined) return contacts;
  const built: AutoMovieRenderCollisionSource.IAssemblyBuilt | undefined = buildCollisionAssemblySource(root);
  return built === undefined ? undefined : readAssemblyContacts(built);
}

interface IAssemblyRecord extends ReadonlyArray<IAssemblyPart> {
  readonly [ASSEMBLY_CONTACTS]?: ReadonlySet<string>;
}
