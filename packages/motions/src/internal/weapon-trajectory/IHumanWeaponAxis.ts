import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A weapon's actual centre and optional other capsule end, world metres.
 */
export type IHumanWeaponAxis = readonly [
  IAutoMovieVector3,
  IAutoMovieVector3 | undefined,
];
