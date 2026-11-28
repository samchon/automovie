import {
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanMountOffSupports } from "../../../../../../packages/motions/src/lexicon/internal/HumanMountOffSupports";
import { vclose } from "../../../internal/vclose";

/**
 * A mounted root and planted toe ball inherit their respective moving material
 * until their own release seconds.
 *
 * Scenarios:
 *
 * 1. A translating, banking support carries the root and the foot's knee and
 *    actual rotation; the ball and hinge seed stay in the foot's coordinates.
 * 2. The foot leaves from its exact world pose while the seat keeps moving.
 * 3. The flight inherits both velocities and its destination stays fixed.
 * 4. Playback after either departure reads the prepared release only.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains different release clocks for seat and toe support, retained foot branch and inherited flight velocity.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a translating and banking material, prepares both releases and samples the Hermite flight and later prepared playback.
 * @evidence contracts/development/testing.md#independent-expectations The foot releases from its exact 180° banked pose while the seat continues moving. Incoming fixture velocities determine departure and the authored landing stays fixed.
 */
export function test_motions_mounted_dismount_supports(): void {
  const start: number = 10;
  const reads: number[] = [];
  function material(film: number): IAutoMovieRigidTransform {
    reads.push(film);
    const t: number = film - start;
    return {
      position: { x: t, y: 0, z: 2 * t },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 0, z: 1 },
        90 * t,
      ),
    };
  }
  const root: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 2 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const seat: HumanMountOffSupports.IFrame = HumanMountOffSupports.frame(
    material,
    start,
    3,
    root,
  );
  const ankle: IAutoMovieVector3 = { x: 1, y: 2, z: 0 };
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 30);
  const contact: IAutoMovieVector3 = { x: 0, y: 0, z: 0.1 };
  const seed: IAutoMovieSwivelSeed = { swivel: 17, branch: 1 };
  const foot: HumanMountOffSupports.IFoot = HumanMountOffSupports.foot(
    {
      point: ankle,
      rotation,
      bend: { x: 1, y: 2.5, z: 0 },
      contact,
      planted: true,
      seed,
    },
    HumanMountOffSupports.frame(material, start, 2, {
      position: ankle,
      rotation,
    }),
  );

  // A +90-degree bank sends (x,y,z) to (-y,x,z), then translates by (1,0,2).
  const halfway: HumanMountOffSupports.IFoot["end"] = foot.at(1);
  const toe: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const toeDirection: IAutoMovieVector3 = { x: 0.5, y: 0, z: Math.sqrt(3) / 2 };
  TestValidator.predicate(
    "seat and held foot keep the complete rigid placement and limb branch",
    seat.at(0) === root &&
      vclose(seat.at(1).position, { x: 0, y: 0, z: 4 }) &&
      vclose(halfway.point, { x: -1, y: 1, z: 2 }) &&
      vclose(halfway.bend, { x: -1.5, y: 1, z: 2 }) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(halfway.rotation, toe),
        toeDirection,
      ) &&
      vclose(
        AutoMovieEngineVector3.add(
          halfway.point,
          AutoMovieEngineQuaternion.rotateVector(halfway.rotation, contact),
        ),
        { x: -0.95, y: 1, z: 2 + 0.05 * Math.sqrt(3) },
      ) &&
      halfway.contact === contact &&
      halfway.seed === seed,
  );
  const count: number = reads.length;
  TestValidator.predicate(
    "the 180-degree bank is captured only at the real foot departure",
    vclose(foot.end.point, { x: 1, y: -2, z: 4 }) &&
      vclose(seat.end.position, { x: 4, y: 0, z: 8 }) &&
      foot.at(2) === foot.end &&
      foot.at(3) === foot.end &&
      seat.at(3) === seat.end &&
      seat.at(4) === seat.end &&
      reads.length === count,
  );

  // The ankle's release velocity is the translation plus omega cross the
  // rotated local ankle (-1,-2,0). A three-point backward derivative has
  // error at most h²/3 times the circular orbit's third derivative bound.
  const angular: number = Math.PI / 2;
  const velocity: IAutoMovieVector3 = { x: 1 + 2 * angular, y: -angular, z: 2 };
  const error: number =
    (angular ** 3 *
      Math.sqrt(5) *
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep() ** 2) /
    3;
  TestValidator.predicate(
    "departure reads the incoming linear and angular movement",
    vclose(foot.velocity, velocity, error) &&
      vclose(foot.spin, { x: 0, y: 0, z: angular }, 1e-9) &&
      reads.every((film: number): boolean => film <= start + 3),
  );
  const airborne: HumanMountOffSupports.Offset =
    HumanMountOffSupports.departure(foot, 1)!;
  const middle: IAutoMovieRigidTransform = airborne(0.5);
  const turn: number = (5 / 32) * angular;
  const forward: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  TestValidator.predicate(
    "the Hermite departure sends its motion forward and leaves the landing fixed",
    vclose(
      middle.position,
      AutoMovieEngineVector3.scale(velocity, 5 / 32),
      error,
    ) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(middle.rotation, forward), {
        x: Math.cos(turn),
        y: Math.sin(turn),
        z: 0,
      }) &&
      vclose(airborne(1).position, { x: 0, y: 0, z: 0 }) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(airborne(1).rotation, forward),
        forward,
      ) &&
      reads.length === count,
  );
}
