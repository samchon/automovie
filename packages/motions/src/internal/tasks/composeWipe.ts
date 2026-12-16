import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import type { IWipeStroke } from "./IWipeStroke";
import { balanced } from "./balanced";
import { cut } from "./cut";
import { prepareWipeStroke } from "./prepareWipeStroke";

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
    return prepareHumanBaseWithPart(context, {
      clocks: [phases],
      // The failed transport returns its input trace. The palm never got there.
      parts: [base, { ...approach, value: null, ...(approachWarnings.length === 0 ? {} : { warnings: approachWarnings }) }],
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
  return prepareWipeStroke(context, {
    clocks: [phases],
    ...(remaining.balanceWindow === undefined ? {} : { balanceWindow: remaining.balanceWindow }),
    parts: [
      base,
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
    ],
    tails: [remaining.parts],
    interrupts: {
      stand: [cut()],
      walk: [cut()],
      operate: [cut()],
    },
  });
}
