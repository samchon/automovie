import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";

export interface IAssemblyBinding {
  readonly record: readonly IAssemblyPart[];
  readonly members: readonly IBoundAssemblyPart[];
}
