import type { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { IThreadRow } from "./IThreadRow";

// Preserve the passage modes and cue names of 7c7029e77's wardrobe.
export const THREAD_ROWS: Readonly<
  Record<AutoMovieMotionHumanWardrobe.IThread["kind"], IThreadRow>
> = {
  sleeveIn: {
    limb: "Arm",
    direction: "on",
    openingEvent: "sleeveOpening",
    clearEvent: "sleeveClear",
  },
  sleeveOut: {
    limb: "Arm",
    direction: "off",
    openingEvent: "sleeveOpening",
    clearEvent: "sleeveClear",
  },
  footwearOn: {
    limb: "Leg",
    direction: "on",
    openingEvent: "footwearOpening",
    clearEvent: "footwearWorn",
  },
  footwearOff: {
    limb: "Leg",
    direction: "off",
    openingEvent: "footwearOpening",
    clearEvent: "footwearClear",
  },
};
