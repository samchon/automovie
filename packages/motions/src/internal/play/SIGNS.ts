import type { IAutoMovieMotionHumanHandSequencePose } from "@automovie/interface";

import type { AutoMovieMotionHumanPlay } from "../../templates/performance/play/AutoMovieMotionHumanPlay";
import { FOLDED } from "./FOLDED";
import { OPEN } from "./OPEN";
import { THUMB } from "./THUMB";

/** The three rulebook signs as direct digit keys. */
export const SIGNS: Readonly<
  Record<
    AutoMovieMotionHumanPlay.Sign,
    readonly IAutoMovieMotionHumanHandSequencePose[]
  >
> = {
  rock: [
    { type: "pose", digit: "thumb", flexion: THUMB },
    { type: "pose", digit: "index", flexion: FOLDED },
    { type: "pose", digit: "middle", flexion: FOLDED },
    { type: "pose", digit: "ring", flexion: FOLDED },
    { type: "pose", digit: "little", flexion: FOLDED },
  ],
  paper: [
    { type: "pose", digit: "thumb", flexion: OPEN },
    { type: "pose", digit: "index", flexion: OPEN },
    { type: "pose", digit: "middle", flexion: OPEN },
    { type: "pose", digit: "ring", flexion: OPEN },
    { type: "pose", digit: "little", flexion: OPEN },
  ],
  scissors: [
    { type: "pose", digit: "thumb", flexion: THUMB },
    { type: "pose", digit: "index", flexion: OPEN, spread: 10 },
    { type: "pose", digit: "middle", flexion: OPEN, spread: -10 },
    { type: "pose", digit: "ring", flexion: FOLDED },
    { type: "pose", digit: "little", flexion: FOLDED },
  ],
};
