import type { IHumanSoftGripAnchor } from "../IHumanSoftGripAnchor";
import type { ISimulated } from "./ISimulated";

/** An integration and the grip observations that can revise its last step. */
export interface ISoftSettlement {
  at(step: number): Float64Array;
  hold(grip: IHumanSoftGripAnchor): void;
  finish(step: number): ISimulated;
}
