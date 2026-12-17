import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanPlay } from "../../templates/performance/play/AutoMovieMotionHumanPlay";
import { PLAY_ROCK_PAPER_SCISSORS } from "./PLAY_ROCK_PAPER_SCISSORS";
import { PUMPS } from "./PUMPS";
import { SIGNS } from "./SIGNS";
import type { SelectedSignPhase } from "./SelectedSignPhase";

/** Pump the fist on three beats, then show the selected sign. */
export function playRockPaperScissors(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanPlay.IRockPaperScissors>,
): ReturnType<typeof PLAY_ROCK_PAPER_SCISSORS> {
  const {
    side,
    sign,
    beat,
    hold,
    flexion,
    pump,
  }: AutoMovieMotionHumanPlay.IRockPaperScissors = context.params;
  return PLAY_ROCK_PAPER_SCISSORS(context, {
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "prepare", length: beat, fixed: true, event: false },
          { name: "pump1", length: beat, fixed: true },
          { name: "pump2", length: beat, fixed: true },
          { name: "pump3", length: beat, fixed: true },
          { name: "present", length: beat, fixed: true, event: false },
          { name: "reveal", length: hold, fixed: true },
          { name: "relax", length: beat, fixed: true },
        ] satisfies readonly IAutoMovieMotionHumanPhases.IPhase<SelectedSignPhase>[],
      },
    },
    groups: [
      [
        {
          type: "add",
          props: {
            start: "start",
            end: "end",
            rise: beat,
            fall: beat,
            angles: { [`${side}LowerArm`]: [flexion, 0, 0] },
          },
        },
        ...PUMPS.map(
          ([
            start,
            end,
          ]): IAutoMovieMotionHumanPartOf<SelectedSignPhase> => ({
            type: "of",
            props: {
              start,
              end,
              count: 1,
              stroke: {
                type: "joint",
                angles: { [`${side}LowerArm`]: [pump, 0, 0] },
              },
            },
          }),
        ),
        {
          type: "handSequence",
          props: {
            side,
            keys: [
              { time: "pump1", digits: SIGNS.rock, stop: true },
              { time: "present", digits: SIGNS.rock, stop: true },
              { time: "reveal", digits: SIGNS[sign], stop: true },
              { time: "relax", digits: SIGNS[sign], stop: true },
            ],
            back: "end",
          },
        },
      ],
    ],
  });
}
