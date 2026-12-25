import type { ILooseStrained } from "./ILooseStrained";

/** Make the lists into which the strains of one triangle after the other are written. */
export function createStrained(): ILooseStrained {
  return {
    ways: new Float64Array(6),
    values: new Float64Array(3),
    moves: new Float64Array(27),
  };
}
