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
import type { IMotionStrokeTransport } from "../motion-compiler/composition/IMotionStrokeTransport";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import type { IWipeStroke } from "./IWipeStroke";
import { balanced } from "./balanced";
import { cut } from "./cut";
import { prepareWipeStroke } from "./prepareWipeStroke";
import { transportWipeStroke } from "./transportWipeStroke";

/** Approach the stroke before withdrawing, keeping its contact if only the return fails. */
export function composeWipe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  stroke: IWipeStroke,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { base, side, phases, support }: IWipeStroke = stroke;
  const transport: IMotionStrokeTransport = transportWipeStroke(stroke);
  const { strokeStart, strokeEnd, approachWarnings }: IMotionStrokeTransport = transport;
  if ("approach" in transport)
    return prepareHumanBaseWithPart(context, {
      clocks: [phases],
      // The failed transport returns its input trace. The palm never got there.
      parts: [base, { ...transport.approach, value: null, ...(approachWarnings.length === 0 ? {} : { warnings: approachWarnings }) }],
    });
  const withdrawal: ReturnType<IWipeStroke["transport"]> = transport.withdrawal;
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
