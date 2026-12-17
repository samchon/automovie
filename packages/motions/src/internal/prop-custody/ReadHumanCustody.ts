import type { IHumanCustody } from "./IHumanCustody";

export type ReadHumanCustody = (
  t: number,
  takeSocket: boolean,
  takeHand?: boolean,
) => IHumanCustody;
