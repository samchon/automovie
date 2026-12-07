import type { IReading } from "./IReading";

/**
 * Whether a hand meets the prop by its reading at a second.
 */
export function meets(reading: IReading, t: number): boolean {
  return reading.slack >= 0 && t >= reading.needed;
}
