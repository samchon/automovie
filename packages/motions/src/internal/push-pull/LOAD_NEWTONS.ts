import type { IAutoMovieMotionHumanPushPull } from "@automovie/interface";

/**
 * The force a declared load resists a push with, newtons: the three cable-stack
 * loads in Lett and McGill (2006, Ergonomics 49:895).
 */
export const LOAD_NEWTONS: Readonly<
  Record<NonNullable<IAutoMovieMotionHumanPushPull.IParams["load"]>, number>
> = { light: 45.5, moderate: 222.5, heavy: 400.5 };
