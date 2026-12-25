import type { IAutoMovieLightPattern } from "@automovie/interface";

/** Declared pattern specification stored non-enumerably on a point or spot light. */
export interface ILightPatternSpec {
  readonly pattern: IAutoMovieLightPattern;
  readonly reach: number;
}
