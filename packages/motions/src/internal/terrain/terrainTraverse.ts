import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanTerrain } from "../../terrain/AutoMovieMotionHumanTerrain";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Traverse terrain over authored footfalls, then hold the last stance.
 */
export function terrainTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.ITraverse>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { steps, settle, lift, on }: AutoMovieMotionHumanTerrain.ITraverse = context.params;
  if (!(settle > 0)) return refuseDuration("settle", settle);
  for (const [index, step] of steps.entries())
    if (step.seconds < 0) return refuseDuration(`steps[${index}].seconds`, step.seconds);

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
          length: settle,
          fixed: true,
        },
      ],
    });
  const footwork = AutoMovieMotionHumanBase.footwork(context, {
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
  });
  if (!footwork.success) {
    const prefix = footwork.value;
    if (prefix === null) return { ...footwork, value: null };
    const end: number = prefix.end;
    const ratio: number = end / phases.end;
    const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
    if (ratio > 0)
      for (const contact of prefix.contacts)
        if (contact.start < ratio)
          contacts.push({
            ...contact,
            start: contact.start / ratio,
            end: Math.min(contact.end / ratio, 1),
          });
    return {
      ...footwork,
      value: AutoMovieMotionHumanAuthoring.prepare(context, {
        phases: {
          ...phases,
          end,
          events: () => phases.events().filter(
            (event: IAutoMovieMotionEvent): boolean =>
              event.time <= end && event.name !== "arrived",
          ),
        },
        base: { ...prefix, contacts },
        parts: [],
        family: "traverseTerrain",
      }),
    };
  }
  const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: footwork.value,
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
  return { ...footwork, value };

  function refuseDuration(axis: string, value: number): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s" },
      reason: "a traverse step or final stance needs positive time",
      fix: "give the step or hold a positive duration in seconds",
    }, context.offset, context.entry.posture.root);
  }
}
