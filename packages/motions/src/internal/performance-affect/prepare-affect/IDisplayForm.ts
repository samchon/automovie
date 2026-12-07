import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";

/** A display's lengths, seconds, and its pulses. */
export interface IDisplayForm {
  length: number;
  least: number;
  pulses: (shape: IShape) => readonly IPulse[];
}
