import type { IAutoMovieMotionHumanLeadAnimal } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Handler motions that follow a separately staged animal. */
export namespace AutoMovieMotionHumanAnimalLeading {
  /** Keep one hand on the moving lead without taking custody of the animal. */
  export function leadAnimal(
    { on, point = "lead", hand, transition, duration }: IAutoMovieMotionHumanLeadAnimal,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    return {
      name: "leadAnimal",
      law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "input", name: "lead", operation: "gripOn", over: ["base"] }],
        policy: { decisive: "grip" },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: transition, fixed: true, event: false },
            { name: "grip", length: duration - 2 * transition, fixed: true },
            { name: "release", length: transition, fixed: true },
          ],
        },
        operands: {
          lead: {
            type: "gripOn",
            props: {
              target: { type: "site", entity: on, site: point },
              side: hand, start: "start", time: "grip", release: "release", back: "end",
              take: false, recourse: ["lower"],
            },
          },
        },
      },
    };
  }
}
