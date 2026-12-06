import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

export const METADATA: Pick<
  IAutoMovieMotionHumanPrepared,
  "family" | "interrupts" | "accepts"
> = {
  family: "wardrobe",
  interrupts: {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  },
  accepts: {
    sit: [
      { window: { start: "seated", end: 1 }, kind: "inertialize", entry: 0 },
    ],
    pickUp: [
      {
        window: { start: "lifted", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["grip"],
      },
    ],
  },
};
