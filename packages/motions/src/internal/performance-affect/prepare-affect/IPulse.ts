import type { IBoneAngles } from "./IBoneAngles";
import type { IKey } from "./IKey";

/** One value over a display and the angles it scales. */
export interface IPulse {
  angles: readonly IBoneAngles[];
  keys: readonly IKey[];
}
