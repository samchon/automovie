import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { approach } from "../../everyday/internal/approach";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";

/*
 * A human partner's half of a cued dog beat. The dog's own travel, attention
 * (`AutoMovieArchetypeCanineAttention.layer`) and settle run on the dog's
 * ride; the partner answers the shared cue at its own position and tempo,
 * approaching the dog's named site and optionally touching it.
 * Parameter chain: The partner's chain.
 * Parameter partner: The dog, cue, site, hand and whether to touch.
 * Returns: The chain ending at the dog, after the touch when one is asked.
 */
export function sceneCanine<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  partner: IAutoMovieMotionHumanScene.IDogPartner,
): Chain {
  const site: IAutoMovieMotionTarget = {
    kind: "prop",
    subject: partner.dog,
    point: partner.site,
  };
  const near: Chain = chain
    .play({
      name: "approach",
      template: prepareApproach,
      params: { target: site, at: "handing" },
      reads: [partner.dog],
    })
    .sync({
      of: partner.cue.of,
      ...(partner.cue.event === undefined ? {} : { event: partner.cue.event }),
      ...(partner.cue.offset === undefined
        ? {}
        : { offset: partner.cue.offset }),
    });
  return partner.touch
    ? near.play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params: { target: site, hand: partner.hand ?? "right", kind: "pat" },
        reads: [partner.dog],
      })
    : near;
}

/* Keep the approach's measured length and authored events. */
function prepareApproach(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanPrepared {
  const plan: IAutoMovieMotionHumanActionPlan = approach.plan(context);
  const motion: IHumanPlan = planHumanAction(plan, context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: motion.end, fixed: true, event: false }],
  });
  const yields: IAutoMovieMotionHumanActionPlan["yields"] =
    plan.yields ?? approach.yields;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    interrupts: approach.interrupts,
    ...(yields === undefined ? {} : { yields }),
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  });
}
