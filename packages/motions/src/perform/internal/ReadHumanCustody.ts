import type { IHumanCustody } from "./IHumanCustody";

type Read = (t: number, takeSocket: boolean, takeHand?: boolean) => IHumanCustody;

export type { Read as ReadHumanCustody };
