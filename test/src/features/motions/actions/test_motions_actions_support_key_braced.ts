import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";
import { prepareSupportContactForm } from "../../../../../packages/motions/src/compose/locomotion/prepareSupportContactForm";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { supportContactPoints } from "../../../../../packages/motions/src/compose/locomotion/supportContact";
import { supportKeySolved } from "../../../../../packages/motions/src/compose/locomotion/supportKey";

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
  const quiet: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const right: IAutoMovieVector3 = supportContactPoints(body, quiet, [
    { contact: { part: "rightFoot", kind: "bear" }, at: null },
  ])[0]!;
  const toes: IAutoMovieVector3 = poseBones(
    body,
    resolveHumanPosture(body, quiet).pose,
  ).get("leftToes")!.worldPosition;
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
    return supportKeySolved(
      body,
      quiet,
      quiet,
      [stance],
      (): IAutoMovieVector3 => ({ x: right.x, y: 0, z: right.z }),
      "lift",
      10,
      [swing],
      prepareSupportContactForm(body),
      false,
      false,
      braced,
    );
  }
  const free: IAutoMovieMotionHumanPosture = lift(false);
  const held: IAutoMovieMotionHumanPosture = lift(true);
  TestValidator.predicate(
    "an unbraced lift rolls the body",
    Math.abs(free.roll) > 1,
  );
  const lifted: IAutoMovieVector3 = poseBones(
    body,
    resolveHumanPosture(body, held).pose,
  ).get("leftToes")!.worldPosition;
  TestValidator.predicate(
    "a braced lift keeps the roll and still lifts the toes",
    nclose(held.roll, quiet.roll) && Math.abs(lifted.y - swing.goal.y) < 0.01,
  );
}
