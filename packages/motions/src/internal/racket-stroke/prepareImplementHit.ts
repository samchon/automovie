import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { IImplementHitPlan } from "./IImplementHitPlan";
import { planImplementHit } from "./planImplementHit";
import { prepareHumanBaseWithTail } from "../part-composition/prepareHumanBaseWithTail";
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
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    { phases },
  );
  const footing: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [base],
  );
  // Keep the planted stroke's existing 32 cm maximum drop.
  const prepared: ReturnType<typeof fit> = AutoMovieMotionHumanTrunk.fitCrouch(0.32, fit);
  return planned.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...planned.warnings, ...(prepared.warnings ?? [])],
      };

  function fit(
    crouchDepth?: number,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    const parts: IAutoMovieResult.ISuccess<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError>[] = [];
    function decline(part: IAutoMovieMotionHumanAuthoring.IPartOutcome): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
      return prepareHumanBaseWithTail(context, {
        clocks: [phases],
        parts: [base],
        tails: [[...parts, part]],
        family: p.kind,
      });
    }
    if (crouchDepth !== undefined) {
      const crouched: ReturnType<typeof AutoMovieMotionHumanTrunk.crouch> =
        AutoMovieMotionHumanTrunk.crouch(footing, {
          phases,
          start: "start",
          end: "end",
          rise: p.ready,
          fall: p.recovery,
          depth: crouchDepth,
          pitch: p.lean ?? 18,
        });
      if (!crouched.success) return decline(crouched);
      parts.push(crouched);
    } else if (p.lean !== undefined) {
      const lean: ReturnType<typeof AutoMovieMotionHumanTrunk.lean> = AutoMovieMotionHumanTrunk.lean(
        footing,
        {
          phases,
          start: "start",
          end: "end",
          rise: p.ready,
          fall: p.recovery,
          toward: { type: "heading", azimuth: 0 },
          angle: p.lean,
          share: "hips",
        },
      );
      if (!lean.success) return decline(lean);
      parts.push(lean);
    }
    if (!turns.success) return decline(turns);
    if (turns.value.length > 0) {
      const turned: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
        footing,
        parts.map(
          (part: (typeof parts)[number]): IAutoMovieMotionHumanPreparedPart => part.value,
        ),
      );
      for (const turn of turns.value) {
        const fittedTurn: ReturnType<typeof AutoMovieMotionHumanTrunk.turn> = AutoMovieMotionHumanTrunk.turn(
          turned,
          turn,
        );
        if (!fittedTurn.success) return decline(fittedTurn);
        parts.push(fittedTurn);
      }
    }
    const poised: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
      footing,
      parts.map(
        (part: (typeof parts)[number]): IAutoMovieMotionHumanPreparedPart => part.value,
      ),
    );
    const strike: ReturnType<typeof AutoMovieMotionHumanReach.strike> =
      AutoMovieMotionHumanReach.strike(poised, plan.reach);
    if (!strike.success) return decline(strike);
    const carrying: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
      poised,
      [strike.value],
    );
    const second: ReturnType<typeof AutoMovieMotionHumanGrip.on> = AutoMovieMotionHumanGrip.on(
      carrying,
      plan.grip,
    );
    if (!second.success) return decline(second);
    const held: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> = AutoMovieMotionHumanCustody.prepareCarry(
      context,
      {
        phases,
        prop: p.tool,
        sides: [plan.lead],
        start: "start",
        end: "end",
      },
    );
    if (!held.success) return prepareHumanBaseWithTail(context, {
      clocks: [phases], parts: [base], tails: [[...parts, strike, second, held]], family: p.kind,
    });
    const gripped: IAutoMovieMotionHumanPreparedPart = second.value;
    return prepareHit(context, {
      clocks: [phases],
      parts: [base],
      tails: [hit()],
      family: p.kind,
    });

    /** Publish the fitted chain, then strike the ball only when the tail is read. */
    function* hit(): Generator<IAutoMovieMotionHumanAuthoring.IPartOutcome, void, undefined> {
      yield* parts;
      yield strike;
      yield second;
      yield held;
      yield AutoMovieMotionHumanCustody.strike(
        AutoMovieMotionHumanAuthoring.over(carrying, [gripped]),
        plan.ball,
      );
    }
  }
}
