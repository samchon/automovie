import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanArmMirror } from "../../../../../packages/motions/src/posture/internal/HumanArmMirror";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { humanContactFreedomMirrored } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomMirrored";
import type { IHumanContactFreedomAxis } from "../../../../../packages/motions/src/posture/internal/IHumanContactFreedomAxis";
import { humanContactFreedomHeld } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomHeld";
import { humanContactFreedomPoint } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomPoint";
import { humanContactFreedomResidual } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomResidual";
import { humanContactFreedomAxis } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomAxis";

/**
 * `HumanContactFreedom` is the one reader of a held contact's freedom: the
 * rotation a site holds the hand to once its free turns are taken (`held`),
 * the site's point moved by a free slide (`point`), the residual directions
 * left to linearise (`residual`), the free axis a fit searches (`axis`) and
 * the mirror image (`mirrored`). Every arm-planner and fit reading of a held
 * hand's turn goes through it, so its identities are the planner's.
 *
 * Angles are read by cos of a quaternion dot, whose rounding near zero is
 * about 1e-6 degrees, so angle identities hold to 1e-5 degrees.
 *
 * Scenarios:
 *
 * 1. The defect class it closes, failing before: with no freedom, a hand that
 *    only twists about a round bar is read as turned by the whole twist; with a
 *    cylinder about that bar it is read as not turned at all.
 * 2. Swing–twist identity over a grid of asked rotations, free axes, swings
 *    across the axis and twists about it: for `hand = asked · swing · twist`
 *    the angle left between `held` and the hand is exactly the swing's.
 * 3. Minimality: over a grid of hands, `held` leaves no larger an angle than
 *    the asked rotation turned about the axis by any other twist on a fine
 *    grid (it is the minimising twist).
 * 4. A slab's bounded turn: a twist inside its bounds is absorbed, one past a
 *    bound leaves exactly the excess.
 * 5. A hook: free about its bar, its diagonal about the palm normal absorbed
 *    up to the bound and the excess left past it.
 * 6. A palm round a ball (`ISphere.round`): the hand swung about the ball's
 *    centre within the band is held exactly, the site's point carried with it
 *    on the sphere; past the band the point stops at the band's arc.
 * 7. A grip sliding on a bar (`ICylinder.slide`): the point follows the
 *    contact's place along the axis, clamped to the slide, and ignores its
 *    offset across the axis.
 * 8. A fixed or absent freedom holds the asked rotation and the site's point.
 * 9. `residual`, `axis` and `mirrored`: the residual directions are unit,
 *    square to each other and to every free axis; `axis` carries a slab's
 *    bounds; mirroring twice is the identity.
 * 10. Determinism: the same inputs give bitwise equal outputs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States each reader's contract and the identity, bound and mirror cases that pin it.
 * @evidence contracts/development/testing.md#behavioral-verification Builds hands from asked rotations by known swings and twists over grids of axes and angles, and reads every exported function of the owner.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is the closed form the hand was built from (the swing's angle, a bound's excess, a rotation about the ball's centre), not a second run of the code.
 */
export function test_motions_posture_contact_freedom(): void {
  const Q: typeof AutoMovieEngineQuaternion = AutoMovieEngineQuaternion;
  const V: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  function turn(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
    return Q.fromAxisAngle(V.normalize(axis), degrees);
  }
  function angle(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
    const dot: number = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
    return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
  }
  function across(u: IAutoMovieVector3): IAutoMovieVector3 {
    const helper: IAutoMovieVector3 =
      Math.abs(u.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
    return V.normalize(V.cross(u, helper));
  }
  const axes: IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
    V.normalize({ x: 1, y: 2, z: -3 }),
    V.normalize({ x: -0.3, y: 0.1, z: 0.9 }),
  ];
  const askeds: IAutoMovieQuaternion[] = [
    Q.identity(),
    turn({ x: 0, y: 1, z: 0 }, 70),
    turn({ x: 1, y: -1, z: 0.5 }, 133),
  ];

  // 1. The defect class: a pure twist about the bar.
  const bar: IAutoMovieVector3 = V.normalize({ x: 0.2, y: 0.1, z: 1 });
  const rolled: IAutoMovieQuaternion = Q.multiply(askeds[1]!, turn(bar, 37));
  TestValidator.predicate(
    "without a freedom, a pure twist about the bar reads as the whole twist",
    nclose(angle(humanContactFreedomHeld(askeds[1]!, undefined, rolled), rolled), 37, 1e-7),
  );
  TestValidator.predicate(
    "with a cylinder about the bar, the same twist reads as no turn",
    angle(
      humanContactFreedomHeld(askeds[1]!, { type: "cylinder", axis: bar }, rolled),
      rolled,
    ) < 1e-6,
  );

  // 2. Swing–twist identity: the residual is exactly the swing.
  let identities: boolean = true;
  for (const asked of askeds)
    for (const u of axes) {
      const v: IAutoMovieVector3 = across(u);
      for (const swing of [0, 5, 30, 90, 150])
        for (const twist of [-170, -60, 0, 20, 179]) {
          const hand: IAutoMovieQuaternion = Q.multiply(
            Q.multiply(asked, turn(v, swing)),
            turn(u, twist),
          );
          const held: IAutoMovieQuaternion = humanContactFreedomHeld(
            asked,
            { type: "cylinder", axis: u },
            hand,
          );
          identities &&= nclose(angle(held, hand), swing, 1e-5);
        }
    }
  TestValidator.predicate(
    "the angle left after the free twist is exactly the swing's",
    identities,
  );

  // 3. Minimality over a fine twist grid.
  let minimal: boolean = true;
  for (const asked of askeds)
    for (const u of axes)
      for (const h of axes) {
        const hand: IAutoMovieQuaternion = Q.multiply(asked, turn(h, 47));
        const left: number = angle(
          humanContactFreedomHeld(asked, { type: "cylinder", axis: u }, hand),
          hand,
        );
        for (let t: number = -180; t <= 180; t += 0.5)
          minimal &&= left <= angle(Q.multiply(asked, turn(u, t)), hand) + 1e-5;
      }
  TestValidator.predicate("the held twist leaves the least angle", minimal);

  // 4. A slab's bounded turn.
  const face: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const slab: IAutoMovieMotionContactFreedom = {
    type: "slab",
    normal: face,
    turn: { from: -20, to: 45 },
  };
  let bounded: boolean = true;
  for (const asked of askeds)
    for (const t of [-90, -20, -5, 0, 30, 45, 60, 120]) {
      const hand: IAutoMovieQuaternion = Q.multiply(asked, turn(face, t));
      const excess: number = t < -20 ? -20 - t : t > 45 ? t - 45 : 0;
      bounded &&= nclose(
        angle(humanContactFreedomHeld(asked, slab, hand), hand),
        excess,
        1e-5,
      );
    }
  TestValidator.predicate(
    "a slab absorbs a turn within its bounds and leaves the excess past them",
    bounded,
  );

  // 5. A hook: free about the bar, its diagonal bounded about the palm normal.
  const palm: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const hook: IAutoMovieMotionContactFreedom = {
    type: "hook",
    axis: { x: 1, y: 0, z: 0 },
    across: palm,
    diagonal: 25,
  };
  let hooked: boolean = true;
  for (const asked of askeds)
    for (const twist of [-120, 0, 75])
      for (const diagonal of [-40, -25, 0, 10, 25, 33]) {
        const hand: IAutoMovieQuaternion = Q.multiply(
          Q.multiply(asked, turn({ x: 1, y: 0, z: 0 }, twist)),
          turn(palm, diagonal),
        );
        const excess: number = Math.max(0, Math.abs(diagonal) - 25);
        hooked &&= nclose(
          angle(humanContactFreedomHeld(asked, hook, hand), hand),
          excess,
          1e-5,
        );
      }
  TestValidator.predicate(
    "a hook frees its bar and bounds its diagonal about the palm normal",
    hooked,
  );

  // 6. A palm round a ball.
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const ball: IAutoMovieMotionContactFreedom = {
    type: "sphere",
    normal,
    round: { radius: 0.12, band: 30 },
  };
  let round: boolean = true;
  let stopped: boolean = true;
  for (const asked of askeds) {
    const site: IAutoMovieVector3 = { x: 0.4, y: 1.1, z: -0.2 };
    const centre: IAutoMovieVector3 = V.add(
      site,
      V.scale(Q.rotateVector(asked, normal), 0.12),
    );
    for (const u of axes)
      for (const beta of [0, 10, 29, 45, 80]) {
        // The hand swung rigidly about the ball's centre.
        const swing: IAutoMovieQuaternion = turn(u, beta);
        const hand: IAutoMovieQuaternion = Q.multiply(swing, asked);
        const carried: IAutoMovieVector3 = V.add(
          centre,
          Q.rotateVector(swing, V.subtract(site, centre)),
        );
        const point: IAutoMovieVector3 = humanContactFreedomPoint(
          site,
          asked,
          ball,
          carried,
          hand,
        );
        const off: IAutoMovieVector3 = V.subtract(point, centre);
        const arc: number =
          (Math.acos(
            Math.max(
              -1,
              Math.min(1, V.dot(V.normalize(off), V.normalize(V.subtract(site, centre)))),
            ),
          ) *
            180) /
          Math.PI;
        // The normal's own turn about the centre is the swing's component
        // that moves it; within the band the point is carried exactly.
        const moved: number =
          (Math.acos(
            Math.max(
              -1,
              Math.min(
                1,
                V.dot(Q.rotateVector(hand, normal), Q.rotateVector(asked, normal)),
              ),
            ),
          ) *
            180) /
          Math.PI;
        stopped &&= nclose(V.length(off), 0.12, 1e-9);
        if (moved <= 30) {
          round &&= vclose(point, carried, 1e-9);
          round &&= angle(humanContactFreedomHeld(asked, ball, hand), hand) < 1e-5;
        } else stopped &&= nclose(arc, 30, 1e-6);
      }
  }
  TestValidator.predicate(
    "a hand swung round the ball within its band is held exactly with its point carried",
    round,
  );
  TestValidator.predicate(
    "the point stays on the sphere and stops at the band's arc past it",
    stopped,
  );

  // 7. A grip sliding on a bar.
  const slide: IAutoMovieMotionContactFreedom = {
    type: "cylinder",
    axis: { x: 1, y: 0, z: 0 },
    slide: { back: 0.05, ahead: 0.12 },
  };
  let slid: boolean = true;
  for (const asked of askeds) {
    const site: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.3 };
    const along: IAutoMovieVector3 = Q.rotateVector(asked, { x: 1, y: 0, z: 0 });
    const sideways: IAutoMovieVector3 = across(along);
    for (const t of [-0.2, -0.05, -0.01, 0, 0.07, 0.12, 0.3]) {
      const pad: IAutoMovieVector3 = V.add(
        V.add(site, V.scale(along, t)),
        V.scale(sideways, 0.004),
      );
      slid &&= vclose(
        humanContactFreedomPoint(site, asked, slide, pad, asked),
        V.add(site, V.scale(along, Math.min(0.12, Math.max(-0.05, t)))),
        1e-12,
      );
    }
  }
  TestValidator.predicate(
    "a sliding grip's point follows the contact along the bar within its slide",
    slid,
  );

  // 8. Fixed and absent freedoms.
  const anyHand: IAutoMovieQuaternion = turn({ x: 1, y: 1, z: 1 }, 64);
  const anySite: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  TestValidator.predicate(
    "a fixed or absent freedom holds the asked rotation and the site",
    qclose(humanContactFreedomHeld(askeds[2]!, { type: "fixed" }, anyHand), askeds[2]!, 1e-12) &&
      qclose(humanContactFreedomHeld(askeds[2]!, undefined, anyHand), askeds[2]!, 1e-12) &&
      vclose(
        humanContactFreedomPoint(anySite, askeds[2]!, { type: "fixed" }, V.add(anySite, { x: 0.1, y: 0, z: 0 }), anyHand),
        anySite,
        0,
      ) &&
      vclose(
        humanContactFreedomPoint(anySite, askeds[2]!, { type: "cylinder", axis: bar }, V.add(anySite, bar), anyHand),
        anySite,
        0,
      ),
  );

  // 9. residual, axis and mirrored.
  const freedoms: IAutoMovieMotionContactFreedom[] = [
    { type: "cylinder", axis: bar },
    { type: "sphere", normal },
    slab,
    hook,
  ];
  let square: boolean = true;
  for (const f of freedoms) {
    const rows: readonly IAutoMovieVector3[] = humanContactFreedomResidual(f)!;
    const free: IAutoMovieVector3[] =
      f.type === "hook" ? [f.axis, f.across] : [humanContactFreedomAxis(f)!.axis];
    for (const r of rows) {
      square &&= nclose(V.length(r), 1, 1e-12);
      for (const a of free) square &&= Math.abs(V.dot(r, a)) < 1e-12;
      for (const s of rows) if (s !== r) square &&= Math.abs(V.dot(r, s)) < 1e-12;
    }
  }
  TestValidator.predicate(
    "residual directions are unit, square to each other and to every free axis",
    square &&
      humanContactFreedomResidual(undefined) === undefined &&
      humanContactFreedomResidual({ type: "fixed" }) === undefined &&
      humanContactFreedomResidual(ball)!.length === 0,
  );
  const slabAxis: IHumanContactFreedomAxis = humanContactFreedomAxis(slab)!;
  TestValidator.predicate(
    "a slab's free axis carries its bounds, others turn the whole way",
    slabAxis.from === -20 &&
      slabAxis.to === 45 &&
      humanContactFreedomAxis({ type: "cylinder", axis: bar })!.from === -180 &&
      humanContactFreedomAxis({ type: "fixed" }) === undefined,
  );
  TestValidator.predicate(
    "mirroring a freedom twice is the identity",
    [...freedoms, ball, slide].every(
      (f: IAutoMovieMotionContactFreedom): boolean =>
        JSON.stringify(
          humanContactFreedomMirrored(
            humanContactFreedomMirrored(f, HumanArmMirror.flip),
            HumanArmMirror.flip,
          ),
        ) === JSON.stringify(f),
    ),
  );

  // 10. Determinism.
  const once: IAutoMovieQuaternion = humanContactFreedomHeld(askeds[2]!, hook, anyHand);
  const twice: IAutoMovieQuaternion = humanContactFreedomHeld(askeds[2]!, hook, anyHand);
  TestValidator.predicate(
    "the same inputs give bitwise equal outputs",
    Object.is(once.x, twice.x) &&
      Object.is(once.y, twice.y) &&
      Object.is(once.z, twice.z) &&
      Object.is(once.w, twice.w),
  );
}
