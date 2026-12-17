import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import { compileMotionFoundation } from "../motion-compiler/composition/compileMotionFoundation";
import type { IImplementHitPlan } from "./IImplementHitPlan";
import { planImplementHit } from "./planImplementHit";
import { prepareHit } from "./prepareHit";

/** Drive a held face through checked ball contact with both sporting grips. */
export function prepareImplementHit(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.ImplementHit>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: AutoMovieMotionHumanSport.ImplementHit = context.params;
  const planned: ReturnType<typeof planImplementHit> = planImplementHit(
    context,
  );
  if (!planned.success) return planned;
  const plan: IImplementHitPlan = planned.value;
  const { phases, turns }: IImplementHitPlan = plan;
  // The entered stance is independent of the crouch depth.
  const base: IAutoMovieMotionHumanPreparedPart = compileMotionFoundation("entered")(
    context,
    phases,
  );
  // Keep the planted stroke's existing 32 cm maximum drop.
  const prepared: ReturnType<typeof fit> = AutoMovieMotionHumanTrunk.fitCrouch(
    0.32,
    fit,
  );
  return planned.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...planned.warnings, ...(prepared.warnings ?? [])],
      };

  function fit(
    crouchDepth?: number,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    const lead: IAutoMovieMotionHumanPartTrunkCrouch<string> | IAutoMovieMotionHumanPartTrunkLean<string> | undefined =
      crouchDepth !== undefined
        ? {
            type: "trunkCrouch",
            props: {
              start: "start",
              end: "end",
              rise: p.ready,
              fall: p.recovery,
              depth: crouchDepth,
              pitch: p.lean ?? 18,
            },
          }
        : p.lean !== undefined
          ? {
              type: "trunkLean",
              props: {
                start: "start",
                end: "end",
                rise: p.ready,
                fall: p.recovery,
                toward: { type: "heading", azimuth: 0 },
                angle: p.lean,
                share: "hips",
              },
            }
          : undefined;
    const operands: IAutoMovieMotionHumanOperand<string>[] = lead === undefined
      ? []
      : [lead];
    if (!turns.success)
      return prepareHit(lead?.type, undefined)(context, {
        clocks: [phases],
        parts: [base, turns],
        operands,
        family: p.kind,
      });
    for (const turn of turns.value)
      operands.push({ type: "trunkTurn", props: turn });
    operands.push(
      { type: "reachStrike", props: plan.reach },
      { type: "gripOn", props: plan.grip },
      {
        type: "custodyCarry",
        props: { prop: p.tool, sides: [plan.lead], start: "start", end: "end" },
      },
      { type: "custodyStrike", props: plan.ball },
    );
    return prepareHit(lead?.type, turns.value.length)(context, {
      clocks: [phases],
      parts: [base],
      operands,
      family: p.kind,
    });
  }
}
