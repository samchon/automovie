import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomCone,
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { humanContactFreedomMirrored } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomMirrored";
import { humanContactFreedomHeld } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomHeld";
import { humanContactFreedomPoint } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomPoint";
import { humanContactFreedomResidual } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomResidual";
import { humanContactFreedomAxis } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomAxis";

/**
 * The contact freedoms `ring`, `cone` and the slab's `bias`, read by the one
 * freedom reader every planner uses.
 *
 * Scenarios:
 *
 * 1. Ring: a hand on a steering rim of radius 0.19 m, axis +Z, centre along -Y. A
 *    hand turned 30° about the axis is held as is (the turn is free), and its
 *    contact point goes 30° round the centre (0, -0.19, 0): from (0, 0, 0) to
 *    (-0.19 sin 30°, 0.19 cos 30° - 0.19, 0) in world metres. With `arc` [-20,
 *    20] the same hand is held at 20° and the contact at 20°. A roll about the
 *    rim's tangent is free too. Only the direction to the centre is a held
 *    residual.
 * 2. Cone: a saw's line along +Z may slope 20° to 60° from the site's. A hand
 *    sloped 40° is held as is; one sloped 70° is held at 60°; one sloped 10° is
 *    pushed out to 20°, in the hand's own direction of slope. A hand exactly on
 *    the site's line is pushed 20° about the first direction across it. The
 *    turn about the line is free. The point stays at the site.
 * 3. Slab bias: the fit's axis starts at the bias, and a mirror negates it. Ring
 *    and cone mirror their directions; the arc is negated and reversed.
 */
export function test_motions_authoring_freedom_ring_cone(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const site: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  // 1. Ring.
  const ring: IAutoMovieMotionContactFreedomRing = {
    type: "ring",
    axis: { x: 0, y: 0, z: 1 },
    inward: { x: 0, y: -1, z: 0 },
    radius: 0.19,
  };
  const turned30: IAutoMovieQuaternion = about({ x: 0, y: 0, z: 1 }, 30);
  const sin30: number = Math.sin(Math.PI / 6);
  const cos30: number = Math.cos(Math.PI / 6);
  TestValidator.predicate(
    "ring: a turn about the axis is free and slides the contact",
    qclose(
      humanContactFreedomHeld(identity, ring, turned30),
      turned30,
      1e-12,
    ) &&
      vclose(
        humanContactFreedomPoint(site, identity, ring, site, turned30),
        // The contact at (0, 0, 0) turns +30° about +Z round the centre (0, -0.19, 0).
        { x: -0.19 * sin30, y: -0.19 + 0.19 * cos30, z: 0 },
        1e-12,
      ),
  );
  const bounded: IAutoMovieMotionContactFreedomRing = {
    ...ring,
    arc: { from: -20, to: 20 },
  };
  const at20: IAutoMovieQuaternion = about({ x: 0, y: 0, z: 1 }, 20);
  TestValidator.predicate(
    "ring: the arc bounds the slide",
    qclose(humanContactFreedomHeld(identity, bounded, turned30), at20, 1e-12),
  );
  const rolled: IAutoMovieQuaternion = about({ x: 1, y: 0, z: 0 }, 25);
  TestValidator.predicate(
    "ring: a roll about the rim is free",
    qclose(humanContactFreedomHeld(identity, ring, rolled), rolled, 1e-12),
  );
  const held: readonly IAutoMovieVector3[] | undefined =
    humanContactFreedomResidual(ring);
  TestValidator.predicate(
    "ring: only the direction to the centre is held",
    held !== undefined &&
      held.length === 1 &&
      vclose(held[0]!, { x: 0, y: -1, z: 0 }, 1e-12),
  );

  // 2. Cone.
  const cone: IAutoMovieMotionContactFreedomCone = {
    type: "cone",
    axis: { x: 0, y: 0, z: 1 },
    from: 20,
    to: 60,
  };
  for (const [slope, expected] of [
    [40, 40],
    [70, 60],
    [10, 20],
  ] as const) {
    const hand: IAutoMovieQuaternion = about({ x: 1, y: 0, z: 0 }, slope);
    const result: IAutoMovieQuaternion = humanContactFreedomHeld(
      identity,
      cone,
      hand,
    );
    TestValidator.predicate(
      `cone: a ${slope}° slope is held at ${expected}°`,
      nclose(angleFrom(result, { x: 0, y: 0, z: 1 }), expected, 1e-9) &&
        qclose(result, about({ x: 1, y: 0, z: 0 }, expected), 1e-9),
    );
  }
  const onLine: IAutoMovieQuaternion = humanContactFreedomHeld(
    identity,
    cone,
    identity,
  );
  TestValidator.predicate(
    "cone: a hand on the line is pushed to the least slope",
    nclose(angleFrom(onLine, { x: 0, y: 0, z: 1 }), 20, 1e-9),
  );
  const twistedHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    about({ x: 1, y: 0, z: 0 }, 40),
    about({ x: 0, y: 0, z: 1 }, 50),
  );
  TestValidator.predicate(
    "cone: the turn about the line is free and the point stays",
    qclose(
      humanContactFreedomHeld(identity, cone, twistedHand),
      twistedHand,
      1e-9,
    ) &&
      vclose(
        humanContactFreedomPoint(
          site,
          identity,
          cone,
          { x: 1, y: 1, z: 1 },
          twistedHand,
        ),
        site,
      ),
  );

  // 3. Bias and mirrors.
  const slab: IAutoMovieMotionContactFreedomSlab = {
    type: "slab",
    normal: { x: 0, y: 1, z: 0 },
    turn: { from: -30, to: 30 },
    bias: 10,
  };
  const mirroredSlab: IAutoMovieMotionContactFreedom =
    humanContactFreedomMirrored(slab, flip);
  const mirroredRing: IAutoMovieMotionContactFreedom =
    humanContactFreedomMirrored(bounded, flip);
  TestValidator.predicate(
    "bias starts the fit and mirrors",
    humanContactFreedomAxis(slab)?.start === 10 &&
      mirroredSlab.type === "slab" &&
      mirroredSlab.bias === -10 &&
      mirroredRing.type === "ring" &&
      mirroredRing.arc?.from === -20 &&
      mirroredRing.arc?.to === 20 &&
      vclose(mirroredRing.inward, { x: 0, y: -1, z: 0 }),
  );
}

/* A mirror across the hand's YZ plane. */
function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -v.x, y: v.y, z: v.z };
}

function about(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.fromAxisAngle(axis, degrees);
}

/* The angle, degrees, between a rotated line and its unrotated direction. */
function angleFrom(q: IAutoMovieQuaternion, line: IAutoMovieVector3): number {
  const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(q, line);
  const dot: number = v.x * line.x + v.y * line.y + v.z * line.z;
  return (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
}
