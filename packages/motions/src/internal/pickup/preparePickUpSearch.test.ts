import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handover } from "../action-placement/prepare-pace-human-motion/handover";
import { prepareHumanGraspTargetModel } from "../grasp-target/prepareHumanGraspTargetModel";
import { handlingGraspBottle } from "../grasp/handlingGraspBottle";
import { prepareHumanGripChoice } from "../grasp/prepareHumanGripChoice";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { entered } from "../whole-body-reach/human-reach-stance/entered";
import type { IStance } from "./pick-up-posture/IStance";
import { prepareReaches } from "./pick-up-posture/prepareReaches";
import type { ISearched } from "./pick-up-search/ISearched";
import { preparePickUpSearch } from "./preparePickUpSearch";

test("settlement reads only placed arm fits at the same support and material wrist", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: handlingGraspBottle.IProp = handlingGraspBottle({ x: 0.2, y: 0.9, z: 0.3 });
  const params: IAutoMovieMotionHumanPickUp.IParams = {
    prop: prop.subject, hand: "right", handle: "handle",
  };
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  const settled: ReturnType<typeof handover> = handover({ fixed: placed.fixed, arms: [], seats: undefined });
  const initial: IAutoMovieMotionHumanPosture = motionActionContext(body, params).entry.posture;
  function rank(owner: typeof placed, posture: IAutoMovieMotionHumanPosture, shift: number): void {
    const moved: handlingGraspBottle.IProp = handlingGraspBottle({ x: 0.2 + shift, y: 0.9, z: 0.3 });
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams> =
      motionActionContext(body, params, { props: [moved], posture, handover: owner });
    requireMotionValue(prepareHumanGripChoice(context, {
      prop: params.prop, site: params.handle, side: "right", time: 0,
    }));
    const target: IAutoMovieMotionHumanGrasp.ITarget = requireMotionValue(
      prepareHumanGraspTargetModel(moved, params.handle),
    ).at(moved.frame);
    requireMotionValue(preparePickUpSearch(context, "right", 0.1, target))(entered(posture));
  }
  rank(placed, initial, 0);
  let reused: number = 0;
  let total: number = 0;
  for (const group of [placed.fixed?.affordanceGrips, placed.fixed?.pickupGrips]) {
    assert.ok(group?.[0]?.arms.right.length);
    for (const stance of group) {
      total += stance.arms.right.length;
      stance.arms.right = stance.arms.right.map(({ goal, fitted }) => ({
        goal,
        get fitted(): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
          ++reused;
          return fitted;
        },
      }));
    }
  }
  rank(settled, structuredClone(initial), 0);
  assert.equal(reused, total);
  rank(settled, initial, 0.05);
  rank(settled, { ...initial, root: { ...initial.root, z: initial.root.z + 0.02 } }, 0);
  assert.equal(reused, total);
});

test("reuses a zero-turn pickup only inside its own fixed search", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: handlingGraspBottle.IProp = handlingGraspBottle({ x: 0.2, y: 0.9, z: 0.3 });
  const params: IAutoMovieMotionHumanPickUp.IParams = {
    prop: prop.subject, hand: "right", handle: "handle",
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams> =
    motionActionContext(body, params, { props: [prop] });
  const target: IAutoMovieMotionHumanGrasp.ITarget = requireMotionValue(
    prepareHumanGraspTargetModel(prop, "handle"),
  ).at(prop.frame);
  const seek: NonNullable<ReturnType<typeof preparePickUpSearch>["value"]> =
    requireMotionValue(preparePickUpSearch(context, "right", 0, target));
  const initial: ISearched = seek(entered(context.entry.posture));
  const turned: IStance = entered(initial.stance.posture);
  const repeated: ISearched = seek(turned, initial);
  assert.equal(repeated.stance, turned);
  assert.equal(repeated.chosen, initial.chosen);
  assert.equal(repeated.withinReach,
    prepareReaches(context, "right")(turned.posture)(repeated.chosen.wrist));
  const changed: ISearched = seek(entered({ ...turned.posture }), repeated);
  assert.notEqual(changed.chosen, initial.chosen);
  assert.deepEqual(changed.chosen, initial.chosen);
});
