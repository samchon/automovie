import type { IBackToBackLoadSegment } from "./IBackToBackLoadSegment";

/** The trunk segments above the pelvis. */
export const BACK_TO_BACK_LOAD_TRUNK: Readonly<Partial<Record<IBackToBackLoadSegment["bone"], true>>> = {
  spine: true,
  chest: true,
  upperChest: true,
  neck: true,
  head: true,
};
