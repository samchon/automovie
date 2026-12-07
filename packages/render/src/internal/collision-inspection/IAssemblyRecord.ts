import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import type { IAssemblyPart } from "./IAssemblyPart";

/** An assembly's built parts, with the contact pairs recorded on it. */
export interface IAssemblyRecord extends ReadonlyArray<IAssemblyPart> {
  readonly [ASSEMBLY_CONTACTS]?: ReadonlySet<string>;
}
