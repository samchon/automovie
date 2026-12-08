import type { IAgainst } from "./IAgainst";
import type { IHumanClearanceFramed } from "./IHumanClearanceFramed";

export interface IExternalSubject {
  readonly framed: readonly IHumanClearanceFramed[];
  readonly against: readonly IAgainst[];
}
