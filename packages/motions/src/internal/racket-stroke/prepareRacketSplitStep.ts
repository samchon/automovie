import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Fit both plants around a split step's airborne change of stance. */
export function prepareRacketSplitStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const p: IAutoMovieMotionHumanRacket.IParams = context.params;
  const split: IAutoMovieMotionHumanRacket.ISplitStep | undefined = p.split;
  if (split === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "split",
      value: split,
      reason: "the split step needs its landing width and the push and reception keys",
      fix: "give the authored split setup for this actor",
    });
  AutoMovieMotionHumanEntry.planted(context);
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: ([
      ["gather", "dip"], ["dip", "takeoff"], ["takeoff", "flight"],
      ["touchdown", "absorb"], ["absorbed", "settle"],
    ] as const).map(([name, key]) => ({
      name,
      length: HumanMotionBound.above(`split.${key}.seconds`, split[key].seconds, 0, "s"),
      fixed: true,
      event: name === "takeoff" || name === "touchdown",
    })),
  });
  return prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, {
      phases,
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
    }),
    (base) => {
      const parts: IAutoMovieMotionHumanPreparedPart[] = [];
      if (p.implement !== undefined) {
        const lead: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
          prop: p.implement,
          ...(p.hand === undefined ? {} : { side: p.hand }),
          axis: "implement",
        });
        parts.push(AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: p.implement,
          sides: [lead],
          start: "start",
          end: "end",
        }));
      }
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        family: "racket",
        phases,
        base,
        parts,
        decisive: "touchdown",
      });
    },
  );
}
