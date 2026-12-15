import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanGraspTargetModel } from "../grasp-target/prepareHumanGraspTargetModel";
import { handlingGraspBottle } from "../grasp/handlingGraspBottle";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { entered } from "../whole-body-reach/human-reach-stance/entered";
import type { IStance } from "./pick-up-posture/IStance";
import { prepareReaches } from "./pick-up-posture/prepareReaches";
import type { ISearched } from "./pick-up-search/ISearched";
import { preparePickUpSearch } from "./preparePickUpSearch";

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
