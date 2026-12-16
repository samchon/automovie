import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRacket,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareSplit } from "./prepareSplit";

/** Fit both plants around a split step's airborne change of stance. */
export function prepareRacketSplitStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const p: IAutoMovieMotionHumanRacket.IParams = context.params;
  const split: IAutoMovieMotionHumanRacket.ISplitStep | undefined = p.split;
  if (split === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "split",
      value: split,
      reason: "the split step needs its landing width and the push and reception keys",
      fix: "give the authored split setup for this actor",
    }, context.entry.time);
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const beats: [string, keyof Pick<IAutoMovieMotionHumanRacket.ISplitStep, "dip" | "takeoff" | "flight" | "absorb" | "settle">][] = [
    ["gather", "dip"],
    ["dip", "takeoff"],
    ["takeoff", "flight"],
    ["touchdown", "absorb"],
    ["absorbed", "settle"],
  ];
  const timing: IAutoMovieMotionHumanPhases.IPhase[] = [];
  for (const [name, key] of beats) {
    const bound: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      `split.${key}.seconds`,
      split[key].seconds,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      },
    );
    if (!bound.success) return bound;
    timing.push({
      name,
      length: bound.value,
      fixed: true,
      event: name === "takeoff" || name === "touchdown",
    });
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, { phases: timing });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const support: IAutoMovieMotionHumanPartSupport<string>["props"] = {
    keys: [
      { time: "dip", posture: split.dip.posture },
      { time: "takeoff", posture: split.takeoff.posture },
      { time: "touchdown", posture: split.flight.posture },
      { time: "absorbed", posture: split.absorb.posture },
      { time: "end", posture: split.settle.posture },
    ],
    flights: [{ start: "takeoff", end: "touchdown" }],
    contacts: (["left", "right"] as const).flatMap(
      (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
        { ...AutoMovieMotionHumanFoot.entryContact(context, side), end: "takeoff" },
        { effector: { type: "foot", point: "sole", side }, target: split.feet[side], start: "touchdown" },
      ],
    ),
    balance: "free",
    ends: "standing",
  };
  const base: ReturnType<typeof AutoMovieMotionHumanBase.support> =
    AutoMovieMotionHumanBase.support(context, { ...support, phases });
  // The entry hold is read only after the support is admitted.
  const held: ReturnType<typeof admitHumanEntryHeld> | undefined = p.implement === undefined || !base.success
    ? undefined
    : admitHumanEntryHeld(context, {
        prop: p.implement,
        ...(p.hand === undefined ? {} : { side: p.hand }),
        axis: "implement",
      });
  const prepared: ReturnType<typeof prepareHumanSupportedAction> = held?.success === false
    ? prepareHumanSupportedAction(
        context,
        phases,
        base,
        (): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> => held,
      )
    : prepareSplit[held === undefined ? 0 : 1]!(context, {
        clocks: [phases],
        parts: [base],
        operands: held === undefined
          ? []
          : [{
              type: "custodyCarry",
              props: { prop: p.implement!, sides: [held.value], start: "start", end: "end" },
            } satisfies IAutoMovieMotionHumanPartCustodyCarry<string>],
      });
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
