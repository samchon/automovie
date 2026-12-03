import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomCone,
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanContactFreedom } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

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
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the projected rotation and point, fit axes and mirror bounds.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public contact projections, turn and residual axes, and mirror on typed geometry.
 * @evidence contracts/development/testing.md#independent-expectations Checks the rim against the circle's sine and cosine, the cone against authored angles, and mirrors against component reflection and signed bounds.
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
  const aboutRing: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(ring.axis);
  const turned30: IAutoMovieQuaternion = aboutRing(30);
  const heldRing: ReturnType<
    typeof AutoMovieMotionHumanContactFreedom.prepareRotation
  > = AutoMovieMotionHumanContactFreedom.prepareRotation(ring);
  const pointOnRing: ReturnType<
    typeof AutoMovieMotionHumanContactFreedom.preparePoint
  > = AutoMovieMotionHumanContactFreedom.preparePoint(site, identity, ring);
  TestValidator.predicate(
    "ring: a turn about the axis is free and slides the contact",
    qclose(heldRing(identity, turned30), turned30, 1e-12) &&
      vclose(pointOnRing(site, turned30), rimPoint(30), 1e-12),
  );
  const bounded: IAutoMovieMotionContactFreedomRing = {
    ...ring,
    arc: { from: -12, to: 20 },
  };
  TestValidator.predicate(
    "ring: the arc bounds the slide",
    qclose(
      AutoMovieMotionHumanContactFreedom.prepareRotation(bounded)(
        identity,
        turned30,
      ),
      aboutRing(20),
      1e-12,
    ) &&
      vclose(
        AutoMovieMotionHumanContactFreedom.preparePoint(
          site,
          identity,
          bounded,
        )(site, turned30),
        rimPoint(20),
        1e-12,
      ),
  );
  const aboutX: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const rolled: IAutoMovieQuaternion = aboutX(25);
  TestValidator.predicate(
    "ring: a roll about the rim is free",
    qclose(heldRing(identity, rolled), rolled, 1e-12) &&
      vclose(pointOnRing(site, rolled), site, 1e-12),
  );
  const held: readonly IAutoMovieVector3[] | undefined =
    AutoMovieMotionHumanContactFreedom.residualAxes(ring);
  const ringAxis: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
    AutoMovieMotionHumanContactFreedom.turnAxis(bounded);
  TestValidator.predicate(
    "ring: only the direction to the centre is held",
    held !== undefined &&
      held.length === 1 &&
      vclose(held[0]!, { x: 0, y: -1, z: 0 }, 1e-12) &&
      ringAxis !== undefined &&
      vclose(ringAxis.axis, { x: 0, y: 0, z: 1 }, 1e-12) &&
      ringAxis.from === -12 &&
      ringAxis.to === 20,
  );

  // 2. Cone.
  const cone: IAutoMovieMotionContactFreedomCone = {
    type: "cone",
    axis: { x: 0, y: 0, z: 1 },
    from: 20,
    to: 60,
  };
  const heldCone: ReturnType<
    typeof AutoMovieMotionHumanContactFreedom.prepareRotation
  > = AutoMovieMotionHumanContactFreedom.prepareRotation(cone);
  for (const [slope, expected] of [
    [40, 40],
    [70, 60],
    [10, 20],
  ] as const) {
    const result: IAutoMovieQuaternion = heldCone(identity, aboutX(slope));
    TestValidator.predicate(
      `cone: a ${slope}° slope is held at ${expected}°`,
      nclose(angleFrom(result, { x: 0, y: 0, z: 1 }), expected, 1e-9) &&
        qclose(result, aboutX(expected), 1e-9),
    );
  }
  const onLine: IAutoMovieQuaternion = heldCone(identity, identity);
  TestValidator.predicate(
    "cone: a hand on the line is pushed to the least slope",
    qclose(
      onLine,
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20),
      1e-12,
    ),
  );
  const twistedHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    aboutX(40),
    aboutRing(50),
  );
  TestValidator.predicate(
    "cone: the turn about the line is free and the point stays",
    qclose(heldCone(identity, twistedHand), twistedHand, 1e-9) &&
      vclose(
        AutoMovieMotionHumanContactFreedom.preparePoint(
          site,
          identity,
          cone,
        )({ x: 1, y: 1, z: 1 }, twistedHand),
        site,
        1e-12,
      ),
  );
  const coneAxis: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
    AutoMovieMotionHumanContactFreedom.turnAxis(cone);
  TestValidator.predicate(
    "cone: the fit may spin fully and has no fixed residual axis",
    coneAxis !== undefined &&
      vclose(coneAxis.axis, { x: 0, y: 0, z: 1 }, 1e-12) &&
      coneAxis.from === -180 &&
      coneAxis.to === 180 &&
      AutoMovieMotionHumanContactFreedom.residualAxes(cone)?.length === 0,
  );

  // 3. Bias and mirrors.
  const slab: IAutoMovieMotionContactFreedomSlab = {
    type: "slab",
    normal: { x: 0, y: 1, z: 0 },
    turn: { from: -30, to: 45 },
    bias: 10,
  };
  const mirror: ReturnType<
    typeof AutoMovieMotionHumanContactFreedom.prepareMirror
  > = AutoMovieMotionHumanContactFreedom.prepareMirror(flip);
  const mirroredSlab: IAutoMovieMotionContactFreedom = mirror(slab);
  const mirroredRing: IAutoMovieMotionContactFreedom = mirror({
    ...bounded,
    inward: { x: 1, y: 0, z: 0 },
  });
  const mirroredCone: IAutoMovieMotionContactFreedom = mirror({
    ...cone,
    axis: { x: 1, y: 0, z: 0 },
  });
  TestValidator.predicate(
    "bias starts the fit and mirrors",
    AutoMovieMotionHumanContactFreedom.turnAxis(slab)?.start === 10 &&
      AutoMovieMotionHumanContactFreedom.turnAxis({ ...slab, bias: 0 })
        ?.start === 0 &&
      mirroredSlab.type === "slab" &&
      mirroredSlab.bias === -10 &&
      mirroredSlab.turn?.from === -45 &&
      mirroredSlab.turn.to === 30 &&
      mirroredRing.type === "ring" &&
      mirroredRing.arc?.from === -20 &&
      mirroredRing.arc.to === 12 &&
      vclose(mirroredRing.inward, { x: -1, y: 0, z: 0 }, 1e-12) &&
      vclose(mirroredRing.axis, { x: 0, y: 0, z: 1 }, 1e-12) &&
      mirroredCone.type === "cone" &&
      mirroredCone.from === 20 &&
      mirroredCone.to === 60 &&
      vclose(mirroredCone.axis, { x: -1, y: 0, z: 0 }, 1e-12),
  );
}

/* A mirror across the hand's YZ plane. */
function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -v.x, y: v.y, z: v.z };
}

/** Circle of radius 0.19 m centered at world (0, -0.19, 0). */
function rimPoint(degrees: number): IAutoMovieVector3 {
  const radians: number = (degrees * Math.PI) / 180;
  return {
    x: -0.19 * Math.sin(radians),
    y: 0.19 * (Math.cos(radians) - 1),
    z: 0,
  };
}

/* The angle, degrees, between a rotated line and its unrotated direction. */
function angleFrom(q: IAutoMovieQuaternion, line: IAutoMovieVector3): number {
  const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(q, line);
  const dot: number = v.x * line.x + v.y * line.y + v.z * line.z;
  return (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
}
