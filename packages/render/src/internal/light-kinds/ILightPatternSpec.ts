import type { IAutoMovieLightPattern } from "@automovie/interface";

/** JSON-cloneable pattern declaration and original physical decay stored on a light. */
export interface ILightPatternSpec {
  readonly pattern: IAutoMovieLightPattern;
  readonly reach: number;
  readonly baseDecay: number;
}
