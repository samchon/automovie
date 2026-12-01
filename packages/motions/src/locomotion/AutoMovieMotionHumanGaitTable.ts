import type {
  IAutoMovieMotionHumanRegistration,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanGait } from "./AutoMovieMotionHumanGait";

/**
 * The gait domain's table: each `AutoMovieMotionHumanGait` template with its
 * descriptor, the data the grammar reads before it prepares one.
 *
 * Another gait, a stop or a jump may cut a walk at any second, since a stance
 * foot is always planted and each plans from the entry's feet. A standing
 * action waits for the last landing.
 */
export const AutoMovieMotionHumanGaitTable: {
  walk: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanWalkParams>;
} = {
  walk: {
    template: AutoMovieMotionHumanGait.walk,
    descriptor: {
      name: "walk",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "stand", window: "anytime", blend: "deliberate" },
          { target: "walk", window: "anytime", blend: "deliberate" },
          { target: "run", window: "anytime", blend: "deliberate" },
          { target: "approach", window: "anytime", blend: "deliberate" },
          { target: "jump", window: "anytime", blend: 0.15 },
          { target: "look", window: { start: 1, end: 1 }, blend: "deliberate" },
          { target: "gesture", window: { start: 1, end: 1 }, blend: "deliberate" },
          { target: "rest", window: { start: 1, end: 1 }, blend: "deliberate" },
          { target: "sit", window: { start: 1, end: 1 }, blend: "deliberate" },
        ],
      }),
      yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    },
  },
};
