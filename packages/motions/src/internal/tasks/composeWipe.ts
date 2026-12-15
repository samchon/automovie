import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import type { IWipeStroke } from "./IWipeStroke";
import { balanced } from "./balanced";
import { cut } from "./cut";

/** Approach the stroke before withdrawing, keeping its contact if only the return fails. */
export function composeWipe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  stroke: IWipeStroke,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { base, side, traced, phases, support }: IWipeStroke = stroke;
  const strokeStart: number = phases.time("strokeStart");
  const strokeEnd: number = phases.time("strokeEnd");
  const approach: ReturnType<IWipeStroke["transport"]> = stroke.transport({
    part: traced,
    stretches: true,
    side,
    span: {
      start: phases.time("start"),
      ready: strokeStart,
      relax: strokeStart,
      end: strokeStart,
    },
  });
  const approachWarnings: readonly IAutoMovieMotionError[] = [
    ...stroke.warnings,
    ...(approach.warnings ?? []),
  ];
  if (!approach.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      // The failed transport returns its input trace. The palm never got there.
      parts: [{ ...approach, value: null, ...(approachWarnings.length === 0 ? {} : { warnings: approachWarnings }) }],
    });
  const approached: IAutoMovieMotionHumanPreparedPart = approach.value;
  const withdrawal: ReturnType<IWipeStroke["transport"]> = stroke.transport({
    part: approached,
    stretches: true,
    side,
    span: {
      start: strokeEnd,
      ready: strokeEnd,
      relax: strokeEnd,
      end: phases.end,
    },
  });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...approachWarnings,
    ...(withdrawal.success ? (withdrawal.warnings ?? []) : []),
  ];
  const arm: IAutoMovieMotionHumanPreparedPart = withdrawal.value;
  const remaining: ReturnType<typeof balanced> = withdrawal.success
    ? balanced(context, phases, arm)
    : { parts: [{ ...withdrawal, value: null }] };
  const partial: boolean = remaining.parts.some(
    (part: IAutoMovieMotionHumanAuthoring.IPartOutcome): boolean => "success" in part && !part.success,
  );
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    ...(remaining.balanceWindow === undefined ? {} : { balanceWindow: remaining.balanceWindow }),
    parts: [
      { success: true, value: arm, ...(warnings.length === 0 ? {} : { warnings }) },
      prepareHumanPart({
        ...(partial ? {
          events: phases.events().filter(({ time }: IAutoMovieMotionEvent): boolean =>
            withdrawal.success || time <= strokeEnd),
        } : {}),
        defaults: stroke.defaults,
        contacts: [
          {
            kind: "plant",
            part: `${side}Hand`,
            support,
            start: strokeStart / phases.end,
            end: strokeEnd / phases.end,
          },
        ],
      }),
      ...remaining.parts,
    ],
    decisive: "strokeStart",
    overlay: true,
    interrupts: {
      stand: [cut()],
      walk: [cut()],
      operate: [cut()],
    },
  });
}
