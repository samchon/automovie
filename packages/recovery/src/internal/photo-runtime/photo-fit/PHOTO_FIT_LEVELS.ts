import { LEVELS } from "./tensor/dimensions";

/** Horizontal sections at 50–76% of stature, measured from the soles. */
export const PHOTO_FIT_LEVELS: readonly number[] = Object.freeze(
  Array.from({ length: LEVELS }, (_, i: number): number => (50 + 2 * i) / 100),
);
