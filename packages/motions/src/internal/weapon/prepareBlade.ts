import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";

/** Plan a blade law once and stage its motion as one fixed phase. */
export function prepareBlade<P extends object>(
  context: IAutoMovieMotionHumanActionContext,
  law: IAutoMovieMotionHumanActionLaw<P>,
  params: P,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const plan: IAutoMovieMotionHumanActionPlan = law.plan({
    ...context,
    params,
  });
  const motion: ReturnType<typeof planHumanAction> = planHumanAction(
    plan,
    context,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "staging", length: motion.end, fixed: true, event: false },
    ],
  });
  const yields: IAutoMovieMotionHumanActionPlan["yields"] =
    plan.yields ?? law.yields;
  return {
    phases,
    base: prepareHumanPlan(motion),
    parts: [],
    family: law.family ?? law.name,
    interrupts: law.interrupts,
    ...(law.accepts === undefined ? {} : { accepts: law.accepts }),
    ...(law.overlay === undefined ? {} : { overlay: law.overlay }),
    ...(law.physical === undefined ? {} : { physical: law.physical }),
    ...(law.balance === undefined ? {} : { balance: law.balance }),
    ...(plan.physicalWindow === undefined
      ? {}
      : { physicalWindow: plan.physicalWindow }),
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
    ...(yields === undefined ? {} : { yields }),
  };
}
