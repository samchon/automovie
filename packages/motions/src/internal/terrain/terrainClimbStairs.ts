import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Climb a flight of stairs up or down from standing before its first
 * nosing, ending with both feet on the last tread.
 */
export function terrainClimbStairs(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbStairs.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { manner, ...flight }: IAutoMovieMotionHumanClimbStairs.IParams =
    context.params;
  const measured = readHumanValidation(context, () => AutoMovieMotionHumanStep.climbing(context, flight));
  if (!measured.success) return measured;
  const climbed = measured.value;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "climb", length: climbed.duration, event: false },
        { name: "arrived", length: climbed.settle },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanStep.climb(context, {
        ...flight,
        phases,
        end: "arrived",
      }),
    ],
    decisive: "arrived",
    // The climb ends into standing or walking once both feet are on the last
    // tread.
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "stand",
          window: { start: "arrived", end: 1 },
          blend: "deliberate",
        },
        {
          target: "walk",
          window: { start: "arrived", end: 1 },
          blend: "deliberate",
        },
      ],
    }),
    // A hand on the rail is the rail's; the other arm stays free.
    ...(flight.rail === undefined
      ? { yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"] }
      : flight.rail.hand === "left"
        ? { yields: ["head", "rightArm", "rightHand"] }
        : { yields: ["head", "leftArm", "leftHand"] }),
  });
}
