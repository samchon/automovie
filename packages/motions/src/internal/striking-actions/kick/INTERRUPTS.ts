import {
  AutoMovieMotionHumanCut,
} from "../../../authoring/AutoMovieMotionHumanCut";

export const INTERRUPTS: ReturnType<typeof AutoMovieMotionHumanCut.table> =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "kick",
        window: { start: 0, end: "chamber" },
        kind: "redirect",
        entry: 0,
      },
    ],
  });
