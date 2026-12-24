import type {
  IAutoMovieMotionHumanLeadAnimal,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Handler motions that follow a separately staged animal. */
export namespace AutoMovieMotionHumanAnimalLeading {
  /** Keep one hand on the moving lead without taking custody of the animal. */
  export function leadAnimal(
    { on, point = "lead", hand, transition, duration }: IAutoMovieMotionHumanLeadAnimal,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "leadAnimal",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "input", name: "lead", operation: "gripOn", over: ["base"] },
        ],
        policy: { decisive: "grip" },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: transition, fixed: true, event: false },
            {
              name: "grip",
              length: {
                type: "split",
                lead: transition,
                exact: true,
                take: "rest",
                of: {
                  type: "split",
                  of: duration,
                  lead: transition,
                  exact: true,
                  take: "rest",
                },
              },
              fixed: true,
            },
            { name: "release", length: transition, fixed: true },
          ],
        },
        operands: {
          lead: AutoMovieMotionHumanGrip.on({
            target: { type: "site", entity: on, site: point },
            side: hand,
            start: "start",
            time: "grip",
            release: "release",
            back: "end",
            take: false,
            recourse: ["lower"],
          }),
        },
      },
    };
  }
}
