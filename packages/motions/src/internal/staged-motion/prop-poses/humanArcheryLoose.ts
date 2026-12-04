import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { release } from "../../../throwing/internal/release";
import { prepareHumanArcheryCue } from "./prepareHumanArcheryCue";

/*
 * Open the drawing hand or perform the authored hand-off at the same named
 * event.
 */
export function humanArcheryLoose(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["archery"]["loose"]
  >,
): IAutoMovieMotionHumanPrepared {
  const { continuation, prop, launch } = context.params;
  if (continuation === undefined) return release(context);
  if (prop !== undefined || launch !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "continuation",
      value: continuation.prop,
      reason: "the staged hand-off has its own prop and destination",
      fix: "supply continuation on its own or use the existing release parameters",
    });
  const plan: IAutoMovieMotionHumanActionPlan = prepareHumanArcheryCue(
    context,
    continuation,
    false,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "handoff", length: plan.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    overlay: true,
    interrupts: {
      any: [
        {
          window: { start: "open", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.15,
        },
      ],
    },
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
    phases,
    base: {
      ...prepareHumanPlan(planHumanAction(plan, context)),
      mounts: plan.mounts ?? [],
      launches: plan.launches ?? [],
    },
    parts: [],
  });
}
