import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import { prepareHumanFootOffset } from "../../../../../packages/motions/src/internal/jump/prepareHumanFootOffset";
import { prepareHumanFootSockets } from "../../../../../packages/motions/src/internal/foot-support/prepareHumanFootSockets";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareRefitHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A leg goal that carries its planned seed keeps the ball of the foot on its
 * contact when the asked turn lies outside the ankle's range, as the searched
 * fit does. On a motorcycle the seeded mount legs were placed in closed form at
 * the bare ankle, so a foot the ankle could not hold level tipped toes-down and
 * the ball left its footrest by 27.7 mm; this guards that.
 *
 * The goal asks the standing left foot 70 degrees toes-up, far past the ankle's
 * dorsiflexion range, with the ball as its contact. Its anchor is the ankle
 * plus the asked turn of the ball's offset. The searched fit and the seeded
 * refit both put the displayed ball on that anchor, and the reached turn is
 * more than 20 degrees off the asked one, so the range did give way.
 */
export async function test_motions_posture_seeded_contact_pivot(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const level: IAutoMovieHumanLimbGoal = standing.limbs.leftLeg!;
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    level.rotation ?? AutoMovieEngineQuaternion.identity(),
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-70),
  );
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "left",
    "ball",
  )();
  const goal: IAutoMovieHumanLimbGoal = {
    ...level,
    rotation,
    contact,
    planted: true,
  };
  const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    goal.point,
    AutoMovieEngineQuaternion.rotateVector(rotation, contact),
  );
  const bones = preparePoseBones(body);
  const sockets = prepareHumanFootSockets(body, "left");
  const resolve = prepareResolveHumanPosture(body);
  function ball(pose: IAutoMoviePose): IAutoMovieVector3 {
    return sockets(bones(pose)).find(
      (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
        socket.socket === "ball",
    )!.point;
  }

  const searched: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = resolve({
    ...standing,
    limbs: { ...standing.limbs, leftLeg: goal },
  });
  const seed: IAutoMovieSwivelSeed | null | undefined = searched.seeds.leftLeg;
  if (seed === undefined || seed === null)
    throw new Error("the searched fit gives the left leg no seed");
  TestValidator.predicate(
    "the searched fit keeps the ball on its contact",
    AutoMovieEngineVector3.distance(ball(searched.pose), anchor) < 5e-4,
  );

  const base: IAutoMoviePose = resolve({
    ...standing,
    limbs: {},
  }).pose;
  const refitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    prepareRefitHumanPosture(body)(base, { leftLeg: { ...goal, seed } }, {});
  const reached: IAutoMovieQuaternion = bones(refitted.pose)[
    AutoMovieEngineBoneIndex.leftFoot
  ]!.worldRotation;
  TestValidator.predicate(
    "the asked turn lies outside the ankle's range",
    AutoMovieEngineQuaternion.angle(reached, rotation) >
      20 * AutoMovieEngineQuaternion.DEG2RAD,
  );
  TestValidator.predicate(
    "the seeded refit keeps the ball on its contact",
    AutoMovieEngineVector3.distance(ball(refitted.pose), anchor) < 5e-4,
  );
}
