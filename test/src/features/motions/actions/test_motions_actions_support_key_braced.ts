import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import { prepareSupportContactForm } from "../../../../../packages/motions/src/internal/support-contacts/prepareSupportContactForm";
import {
  prepareSupportContactPoints,
} from "../../../../../packages/motions/src/internal/support-contacts/prepareSupportContactPoints";
import {
  prepareSupportKeySolved,
} from "../../../../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";

/**
 * A braced support key lifts a foot without rolling the body.
 *
 * The defect: a lift key raised the swing foot by rolling the whole body about
 * the stance foot (7 degrees at the stock walker's lifts), swinging a shoulder
 * 0.14 m off the walker's rail, so no grip held the palm on the rail within the
 * 10 mm the walk admits.
 *
 * Scenarios:
 *
 * 1. Unbraced, the quiet stance lifting its left toes 0.12 m on the right foot
 *    alone rolls the body.
 * 2. Braced, the same key keeps the stance's roll and still holds the right foot
 *    on its place and the left toes at their lift.
 */
export function test_motions_actions_support_key_braced(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const quiet: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const right: IAutoMovieVector3 = prepareSupportContactPoints(body, [
    { contact: { part: "rightFoot", kind: "bear" }, at: null },
  ])(quiet)[0]!;
  const toes: IAutoMovieVector3 = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(quiet).pose,
  )[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;
  const stance: IAutoMovieMotionHumanSupport.IContact = {
    part: "rightFoot",
    kind: "bear",
    target: {
      kind: "point",
      frame: "world",
      at: { x: right.x, y: 0, z: right.z },
    },
  };
  const swing: IAutoMovieMotionHumanBodyFitTypes.ITarget = {
    bone: "leftToes",
    goal: { x: toes.x, y: toes.y + 0.12, z: toes.z },
    axes: ["x", "y", "z"],
  };
  function lift(braced: boolean): IAutoMovieMotionHumanPosture {
    return prepareSupportKeySolved(
      body,
      10,
      prepareSupportContactForm(body),
      braced,
    )(
      quiet,
      quiet,
      [{ ...stance, identity: 0, placed: 0, limb: 0 }],
      (): IAutoMovieVector3 => ({ x: right.x, y: 0, z: right.z }),
      "lift",
      [swing],
      false,
      false,
    );
  }
  const free: IAutoMovieMotionHumanPosture = lift(false);
  const held: IAutoMovieMotionHumanPosture = lift(true);
  TestValidator.predicate(
    "an unbraced lift rolls the body",
    Math.abs(free.roll) > 1,
  );
  const lifted: IAutoMovieVector3 = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(held).pose,
  )[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;
  TestValidator.predicate(
    "a braced lift keeps the roll and still lifts the toes",
    nclose(held.roll, quiet.roll) && Math.abs(lifted.y - swing.goal.y) < 0.01,
  );
}
