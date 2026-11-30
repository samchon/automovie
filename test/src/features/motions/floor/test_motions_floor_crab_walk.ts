import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A chest-up crawl follows its phase clock and alternates diagonal supports.
 *
 * Scenarios:
 *
 * 1. A distance of 0.69 statures takes four strides at the 0.18-stature limit.
 *    Half the travel occurs at the midpoint of its timed phase.
 * 2. At one quarter and a little over one third of travel time, the opposite hands
 *    and feet alternate. All four are planted on arrival.
 * 3. The action's seed varies the timing while preserving the stride count and
 *    geometrical arrival. An inadmissible pelvis height is refused.
 */
export async function test_motions_floor_crab_walk(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const distance: number = 0.69 * body.measure.stature;
  const to: IAutoMovieVector3 = { x: 0, y: 0, z: distance };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lowering", length: 0.8, fixed: true },
        { name: "settled", length: 3.6, fixed: true },
        { name: "arrived", length: 0.5, still: true },
      ],
    });
  const base = {
    phases,
    from: "start",
    settled: "settled",
    arrived: "arrived",
    to,
  };
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanBase.crabWalk(context, base);
  const settled: number = phases.at("settled");
  const arrived: number = phases.at("arrived");
  const from: number = plan.posture(settled).root.z;
  TestValidator.predicate(
    "the authored travel reaches its midpoint and the four-stride arrival",
    AutoMovieMotionHumanBase.crabCycles(context, to) === 4 &&
      nclose(
        plan.posture((settled + arrived) / 2).root.z - from,
        distance / 2,
      ) &&
      nclose(plan.posture(arrived).root.z - from, distance) &&
      nclose(plan.posture(plan.duration).root.z, plan.posture(arrived).root.z),
  );

  function bears(part: string, seconds: number): boolean {
    return plan.contacts.some(
      (window) =>
        window.part === part &&
        window.kind === "plant" &&
        window.support.kind === "ground" &&
        window.from * plan.duration <= seconds &&
        window.to * plan.duration >= seconds,
    );
  }
  // Minimum jerk gives 0.414 cycles at 25% of a four-cycle traversal and
  // 0.941 at 35%. Each alternating pair swings for half of its own cycle.
  const right: number = settled + 0.25 * (arrived - settled);
  const left: number = settled + 0.35 * (arrived - settled);
  TestValidator.predicate(
    "the diagonal pairs alternate and all four bear through the arrival",
    !bears("rightHand", right) &&
      !bears("leftFoot", right) &&
      bears("leftHand", right) &&
      bears("rightFoot", right) &&
      !bears("leftHand", left) &&
      !bears("rightFoot", left) &&
      bears("rightHand", left) &&
      bears("leftFoot", left) &&
      ["leftHand", "rightHand", "leftFoot", "rightFoot"].every(
        (part: string): boolean => bears(part, plan.duration),
      ),
  );

  const takes: IAutoMovieMotionHumanActionPlan[] = ["a", "b"].map(
    (seed: string): IAutoMovieMotionHumanActionPlan =>
      AutoMovieMotionHumanFloor.crabWalk.plan(
        motionActionContext<IAutoMovieMotionHumanCrabWalk.IParams>(
          body,
          { to },
          { seed },
        ),
      ),
  );
  const a: IAutoMovieMotionHumanActionPlan = takes[0]!;
  const b: IAutoMovieMotionHumanActionPlan = takes[1]!;
  TestValidator.predicate(
    "the seeded laws keep the same geometry",
    !nclose(a.duration, b.duration) &&
      a.contacts.length === b.contacts.length &&
      nclose(a.posture(a.duration).root.z, b.posture(b.duration).root.z),
  );
  const tooLow: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanBase.crabWalk(context, { ...base, height: 0.04 }),
  );
  TestValidator.predicate(
    "a low pelvis is refused on height",
    tooLow?.kind === "parameter" && tooLow.axis === "height",
  );
}
