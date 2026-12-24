import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseVolume } from "./ILooseVolume";

/** The sheets and volumes of a request at their rest shapes of one second, in the order of `ILooseMeshes`. */
export interface ILooseMeshShape {
  readonly sheets: readonly ILooseSheet[];
  readonly volumes: readonly ILooseVolume[];
}
