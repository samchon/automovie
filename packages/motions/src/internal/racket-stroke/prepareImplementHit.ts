import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanSport } from "../../sport/AutoMovieMotionHumanSport";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import type { IImplementHitPlan } from "./IImplementHitPlan";
import { planImplementHit } from "./planImplementHit";

/** Drive a held face through checked ball contact with both sporting grips. */
export function prepareImplementHit(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.ImplementHit>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: AutoMovieMotionHumanSport.ImplementHit = context.params;
  const planned: ReturnType<typeof planImplementHit> = planImplementHit(context);
  if (!planned.success) return planned;
  const plan: IImplementHitPlan = planned.value;
  const { phases, turns }: IImplementHitPlan = plan;
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = fit();
  return planned.warnings === undefined ? prepared : {
    ...prepared,
    warnings: [...planned.warnings, ...(prepared.warnings ?? [])],
  };

  function fit(): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases });
    const parts: IAutoMovieMotionHumanPreparedPart[] = [];
    const footing: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
    if (p.lean !== undefined)
      parts.push(AutoMovieMotionHumanTrunk.lean(footing, {
        phases,
        start: "start",
        end: "end",
        rise: p.ready,
        fall: p.recovery,
        toward: { type: "heading", azimuth: 0 },
        angle: p.lean,
        share: "hips",
      }));
    if (!turns.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [...parts, turns], family: p.kind,
    });
    if (turns.value.length > 0) {
      const turned: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(footing, parts);
      parts.push(...turns.value.map(
        (turn: (typeof turns.value)[number]): IAutoMovieMotionHumanPreparedPart => AutoMovieMotionHumanTrunk.turn(turned, turn),
      ));
    }
    const poised: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(footing, parts);
    const strike: ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPreparedPart>> =
      readHumanValidation(poised, () => AutoMovieMotionHumanReach.strike(poised, plan.reach), phases.time(plan.ball.time));
    if (!strike.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [...parts, strike], family: p.kind,
    });
    const carrying: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(poised, [strike.value]);
    const second: ReturnType<typeof AutoMovieMotionHumanGrip.on> = AutoMovieMotionHumanGrip.on(carrying, plan.grip);
    if (!second.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [...parts, second], family: p.kind,
    });
    const held: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> = AutoMovieMotionHumanCustody.prepareCarry(context, {
      phases,
      prop: p.tool,
      sides: [plan.lead],
      start: "start",
      end: "end",
    });
    if (!held.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [...parts, strike, second, held], family: p.kind,
    });
    const ball: ReturnType<typeof AutoMovieMotionHumanCustody.strike> = AutoMovieMotionHumanCustody.strike(
      AutoMovieMotionHumanAuthoring.over(carrying, [second.value]),
      plan.ball,
    );
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [...parts, strike, second, held, ball],
      family: p.kind,
      decisive: plan.ball.time,
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
      }),
    });
  }
}
