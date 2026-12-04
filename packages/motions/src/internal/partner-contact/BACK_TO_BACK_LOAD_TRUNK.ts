import type { IBackToBackLoadSegment } from "./IBackToBackLoadSegment";

/**
 * What the lean's load reads of a body.
 */
/**
 * The trunk's segments above the pelvis.
 */
export const BACK_TO_BACK_LOAD_TRUNK: Readonly<Partial<Record<IBackToBackLoadSegment["bone"], true>>> = {
  spine: true,
  chest: true,
  upperChest: true,
  neck: true,
  head: true,
};
