import type { IHumanTravel } from "./IHumanTravel";

/**
 * What bounds a track's travel.
 */
export interface IPrepareTravelHumanRootBound {
  /** Its input's travel. */
  input: (start: number, end: number) => IHumanTravel;

  /** Its place's travel, metres. */
  position: (start: number, end: number) => number;

  /** Its rotation's, radians. */
  rotation: (start: number, end: number) => number;

  /** How far from its input it holds the root at a second, metres. */
  held: (t: number) => number;
}
