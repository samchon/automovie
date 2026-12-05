import {
  AutoMovieArchetypeBasketballHoop,
  AutoMovieArchetypePuttingGreen,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHit,
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanBallPlayDisc,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { crossing } from "../../../../../packages/motions/src/internal/ball-play/human-ball-play/crossing";
import { opening } from "../../../../../packages/motions/src/internal/ball-play/human-ball-play/opening";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * A hoop's scoring gate comes from its published opening, not its grasp site.
 *
 * Scenarios:
 *
 * 1. On a translated and tilted hoop the gate's centre and normal follow the
 *    opening's placed frame, against its +Y, and its radius is the clear radius
 *    less the ball's.
 * 2. The front `rim` grasp and a putting cup are no scoring opening, and a ball
 *    wider than the clear opening is refused.
 * 3. A launched stock basketball crosses the placed opening downward at 1.05 s and
 *    first hits the floor, where it rebounds. A distant defender leaves the
 *    collision and its time unchanged in either sweep order.
 */
export function test_motions_sport_ball_play_opening(): void {
  const hoop: ReturnType<typeof AutoMovieArchetypeBasketballHoop.create> =
    AutoMovieArchetypeBasketballHoop.create({ ring: 0.45, bar: 0.016 }, 0);
  const frame: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0, z: -3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      90,
    ),
  };
  const aperture: IAutoMovieAffordance = hoop.affordance("rimOpening");
  const gate: IAutoMovieMotionHumanBallPlayDisc = opening(
    aperture,
    frame,
    0.12,
  );
  TestValidator.predicate(
    "the gate is the placed opening, credited downward, for the whole ball",
    vclose(
      gate.centre,
      AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          aperture.frame.translation,
        ),
      ),
      1e-12,
    ) &&
      vclose(gate.normal, { x: 0, y: -1, z: 0 }, 1e-12) &&
      nclose(gate.radius, aperture.radius! - 0.12, 1e-12),
  );

  const cup: IAutoMovieAffordance =
    AutoMovieArchetypePuttingGreen.create().affordance("cup");
  TestValidator.predicate(
    "a grasp, a cup and an oversized ball do not score",
    throwsError(() => opening(hoop.affordance("rim"), frame, 0.12)) &&
      throwsError(() => opening(cup, frame, 0.02)) &&
      throwsError(() => opening(aperture, frame, 0.3)),
  );

  const ball: ReturnType<typeof AutoMovieArchetypeSphericalBall.create> =
    AutoMovieArchetypeSphericalBall.create({ kind: "basketball" }, 0);
  const shape: IAutoMoviePhysicalShapeSphere = ball
    .shapes()
    .find(
      (
        candidate: IAutoMoviePhysicalShape,
      ): candidate is IAutoMoviePhysicalShapeSphere =>
        candidate.kind === "sphere",
    )!;
  const shotGate: IAutoMovieMotionHumanBallPlayDisc = opening(
    aperture,
    frame,
    shape.radius,
  );
  const origin: IAutoMovieProjectile["origin"] = {
    x: shotGate.centre.x + 1.4,
    y: 1.95,
    z: shotGate.centre.z,
  };
  const g: number = AutoMovieEngineGravity.STANDARD;
  const seconds: number = 1.05;
  const shot: IAutoMovieProjectile = {
    origin,
    velocity: {
      x: -1.4 / seconds,
      y: (shotGate.centre.y - origin.y) / seconds + (g * seconds) / 2,
      z: 0,
    },
    gravity: AutoMovieEngineGravity.DOWN,
  };
  const at = AutoMovieEngineAir.prepareProjectile(shot);
  const score: IAutoMovieMotionHumanBallPlay.ICrossing | undefined = crossing(
    {
      prop: () => (t: number): IAutoMovieRigidTransform => ({
        position: at(t).position,
        rotation: frame.rotation,
      }),
    },
    "ball",
    shotGate,
    0,
    2,
  );
  TestValidator.predicate(
    "the whole stock ball descends through the rim opening",
    score !== undefined &&
      nclose(score.time, seconds, 1e-12) &&
      vclose(score.point, shotGate.centre, 1e-12) &&
      at(seconds).velocity.y < 0,
  );

  const projectile: typeof AutoMovieEnginePhysicalProjectile =
    AutoMovieEnginePhysicalProjectile;
  const floor: IAutoMovieProjectileFirstContact.ICollider =
    projectile.planeCollider(
      "floor",
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    );
  const defender: IAutoMovieProjectileFirstContact.ICollider =
    projectile.shapeCollider("defender", shape, {
      position: { x: 8, y: 1, z: 0 },
      rotation: frame.rotation,
    });
  const rim: IAutoMovieProjectileFirstContact.ICollider[] = hoop
    .shapes()
    .map(
      (
        collider: IAutoMoviePhysicalShape,
      ): IAutoMovieProjectileFirstContact.ICollider =>
        projectile.shapeCollider(collider.id, collider, frame),
    );
  const contactTime: number =
    (shot.velocity.y +
      Math.sqrt(shot.velocity.y ** 2 + 2 * g * (origin.y - shape.radius))) /
    g;
  const restitution: number = ball.body!.restitution!;
  const continueFlight = projectile.prepareContinueFlight(shot, {
    kind: "bounce",
    restitution,
    friction: 0,
  });
  for (const scene of [
    [defender, ...rim, floor],
    [floor, ...rim, defender],
  ]) {
    const hit: IAutoMovieHit | null = projectile.firstContact(
      shot,
      scene,
      { start: 0, end: 2 },
      { radius: shape.radius, thickness: 0.016 },
    );
    TestValidator.predicate(
      "the floor is the first contact after scoring in either sweep order",
      hit?.collider === "floor" &&
        hit.time > seconds &&
        nclose(hit.time, contactTime, 1e-5),
    );
    const bounced: IAutoMovieProjectileContinue.ISegment =
      continueFlight(hit!);
    TestValidator.predicate(
      "the stock ball rebounds from the floor",
      bounced.kind === "flight" &&
        bounced.projectile.velocity.y > 0 &&
        nclose(
          bounced.projectile.velocity.y,
          -(shot.velocity.y - g * hit!.time) * restitution,
          1e-10,
        ),
    );
  }
}
