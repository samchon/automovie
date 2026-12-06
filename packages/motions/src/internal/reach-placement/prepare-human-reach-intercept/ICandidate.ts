import type { IArm } from "./IArm";
import type { IReading } from "./IReading";

/**
 * One hand's meeting: its second and the hand's reading there.
 */
export interface ICandidate {
  arm: IArm;
  time: number;
  reading: IReading;
}
