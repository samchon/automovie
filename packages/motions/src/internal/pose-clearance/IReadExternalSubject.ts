import type { IExternalSubject } from "./IExternalSubject";
import type { IHumanClearanceFramed } from "./IHumanClearanceFramed";

export type IReadExternalSubject = (
  framed: readonly IHumanClearanceFramed[],
) => IExternalSubject;
