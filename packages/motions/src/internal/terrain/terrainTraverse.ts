import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanTerrain } from "../../terrain/AutoMovieMotionHumanTerrain";

/**
 * Traverse terrain over authored footfalls, then hold the last stance.
 */
export function terrainTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.ITraverse>,
): IAutoMovieMotionHumanPrepared {
  const { steps, settle, lift, on }: AutoMovieMotionHumanTerrain.ITraverse = context.params;
  const movement: readonly IAutoMovieMotionHumanPhases.IPhase[] = steps.map(
    (
      step: AutoMovieMotionHumanTerrain.ITraverseStep,
      index: number,
    ): IAutoMovieMotionHumanPhases.IPhase => ({
      name: `step${index + 1}`,
      length: step.seconds,
      event: false,
      fixed: true,
    }),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        ...movement,
        {
          name: "arrived",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "settle",
            settle,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.footwork(context, {
      phases,
      start: "start",
      end: "arrived",
      steps: steps.map(
        (
          { seconds: _seconds, ...step }: AutoMovieMotionHumanTerrain.ITraverseStep,
          index: number,
        ): IAutoMovieMotionHumanBase.IFootfall<string> => ({
          ...step,
          time: movement[index + 1]?.name ?? "arrived",
        }),
      ),
      ...(lift === undefined ? {} : { lift }),
      ...(on === undefined ? {} : { on }),
    }),
    parts: [],
    decisive: "arrived",
    family: "traverseTerrain",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "traverseTerrain",
          window: { start: "arrived", end: 1 },
          blend: "deliberate",
          keep: ["stanceFoot"],
        },
      ],
    }),
    yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
  });
}
