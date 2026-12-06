import type {
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieResolveContactEvents,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { reach as humanPropSweepCollidersReach } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/reach";
import { culled as humanPropSweepCollidersCulled } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/culled";
import { preparePointVelocity } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/preparePointVelocity";
import { size as humanPropSweepCollidersSize } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/size";
import { width as humanPropSweepCollidersWidth } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/width";
import { prepareThinnest } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/prepareThinnest";
import type { ISurface as IHumanPropSweepCollidersSurface } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/ISurface";
import { prepareSeparating } from "../../../../../../packages/motions/src/internal/prop-contact/human-prop-sweep-colliders/prepareSeparating";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * How far a reach, size or width may stand from its closed form, metres: sums
 * and square roots of decimetre values, far above their rounding.
 */
const SIZE: number = 1e-12;

/**
 * How far a carried point's velocity may stand from its closed form, m/s: the
 * central difference over 1e-6 s cancels to about 1e-16 / 1e-6 = 1e-10 and its
 * truncation, ω³ r h² / 6, is far below.
 */
const VELOCITY: number = 1e-8;

/** No turn. */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * `HumanPropSweepColliders` reads what a flight sweep needs of colliders: how
 * far a prop's shapes reach, a collider culled by a distance bound, a carried
 * point's velocity, a shape's least thickness, a hull's inscribed width, and
 * the thinnest collider a flight may meet.
 *
 * Scenarios:
 *
 * 1. A ball of 0.1 m at (0.3, 0.4, 0) reaches 0.6 m; a capsule of half length 0.2
 *    and radius 0.05 at the origin 0.25; a box of half extents (0.1, 0.2, 0.2)
 *    at (0, 0, 1) 1.3; a hull whose farthest vertex is 2 m off 2; together the
 *    farthest, 2; nothing, 0.
 * 2. A culled collider answers with the bound where it exceeds the projectile's
 *    radius, without reading the collider, and with the collider's distance or
 *    nearest point within it.
 * 3. A point a metre off a frame turning 2 rad/s about `+Y` moves at (0, 0, -2);
 *    on a frame moving at (3, 0, 0), at (3, 0, 0).
 * 4. A ball's and a capsule's thickness is their diameter, a box's its least full
 *    extent, a unit cube hull's its width, 1; an empty hull and a non-hull have
 *    no width. A flat hull is no collider (the engine refuses a hull that spans
 *    no volume), so `width` never reads one.
 * 5. The thinnest collider among props and the people but the launcher is the
 *    least size of the people's non-finger shapes or the props'; with only the
 *    launcher and no prop, no collider is thin.
 * 6. A round prop at 2 m/s can leave a resting surface. The scan advances 0.125 s
 *    to cross its 0.25 m feature size. An equally fast surface, opposite normal
 *    or uncleared next interval retains the initial contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The collider suite covers reach and minimum thickness, bounded culling, moving-point speed, and certification of departure from an initial contact.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the collider reader on literal shapes, rig fixtures, counted distances and supplied contact data. The checks observe returned distances, velocity, the selected thickness, and the earliest clear scan result.
 * @evidence contracts/development/testing.md#independent-expectations A sphere at (0.3, 0.4, 0) with radius 0.1 reaches 0.6 m. Rotation at 2 rad/s about +Y gives velocity (0, 0, -2) at local +X. Crossing a 0.25 m feature at 2 m/s advances 0.125 s beyond the 1 s contact.
 */
export async function test_motions_perform_sweep_colliders(): Promise<void> {
  const ball: IAutoMoviePhysicalShape = {
    id: "ball",
    material: "rubber",
    kind: "sphere",
    radius: 0.1,
    transform: at({ x: 0.3, y: 0.4, z: 0 }),
  };
  const capsule: IAutoMoviePhysicalShape = {
    id: "rod",
    material: "wood",
    kind: "capsule",
    radius: 0.05,
    halfLength: 0.2,
    transform: ORIGIN,
  };
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "wood",
    kind: "box",
    halfExtents: { x: 0.1, y: 0.2, z: 0.2 },
    transform: at({ x: 0, y: 0, z: 1 }),
  };
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-0.5, 0.5])
    for (const y of [-0.5, 0.5])
      for (const z of [-0.5, 0.5]) corners.push({ x, y, z });
  const cube: IAutoMoviePhysicalShape = {
    id: "cube",
    material: "wood",
    kind: "hull",
    points: corners,
    transform: ORIGIN,
  };
  const spike: IAutoMoviePhysicalShape = {
    ...cube,
    points: [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 },
      { x: 0, y: 0, z: 0 },
    ],
  };

  // 1. Reach.
  TestValidator.predicate(
    "how far shapes reach",
    near(humanPropSweepCollidersReach([ball]), 0.6) &&
      near(humanPropSweepCollidersReach([capsule]), 0.25) &&
      near(humanPropSweepCollidersReach([box]), 1.3) &&
      near(humanPropSweepCollidersReach([spike]), 2) &&
      near(humanPropSweepCollidersReach([ball, capsule, box, spike]), 2) &&
      humanPropSweepCollidersReach([]) === 0,
  );

  // 2. Culling.
  let reads: number = 0;
  function count(): number {
    return reads;
  }
  const near5: IAutoMovieProjectileFirstContact.INearest = {
    distance: 0.05,
    point: { x: 1, y: 2, z: 3 },
    normal: { x: 1, y: 0, z: 0 },
  };
  const collider: IAutoMovieProjectileFirstContact.ICollider = {
    id: "wall",
    nearest: () => {
      ++reads;
      return near5;
    },
  };
  const measured: IAutoMovieProjectileFirstContact.ICollider = {
    ...collider,
    distance: (): number => {
      ++reads;
      return 0.07;
    },
  };
  const a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const far = humanPropSweepCollidersCulled(collider, () => 1, 0.2);
  const close = humanPropSweepCollidersCulled(collider, () => 0.1, 0.2);
  const exact = humanPropSweepCollidersCulled(measured, () => 0.2, 0.2);
  TestValidator.predicate(
    "culled by the bound",
    far.distance!(a, a, 0) === 1 &&
      far.nearest(a, a, 0).distance === 1 &&
      far.nearest(a, a, 0).point === a &&
      count() === 0 &&
      close.distance!(a, a, 0) === 0.05 &&
      close.nearest(a, a, 0) === near5 &&
      count() === 2 &&
      exact.distance!(a, a, 0) === 0.07 &&
      count() === 3,
  );

  // 3. Carried points.
  function spin(seconds: number): IAutoMovieRigidTransform {
    return {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: Math.sin(seconds), z: 0, w: Math.cos(seconds) },
    };
  }
  function slide(seconds: number): IAutoMovieRigidTransform {
    return at({ x: 3 * seconds, y: 0, z: 0 });
  }
  TestValidator.predicate(
    "a carried point's velocity",
    nearV(
      preparePointVelocity(spin)({ x: 1, y: 0, z: 0 }, 0),
      { x: 0, y: 0, z: -2 },
    ) &&
      nearV(
        preparePointVelocity(slide)({ x: 5, y: 1, z: 0 }, 2),
        { x: 3, y: 0, z: 0 },
      ),
  );

  // 4. Sizes.
  TestValidator.predicate(
    "least thicknesses",
    near(humanPropSweepCollidersSize(ball), 0.2) &&
      near(humanPropSweepCollidersSize(capsule), 0.1) &&
      near(humanPropSweepCollidersSize(box), 0.2) &&
      Math.abs(humanPropSweepCollidersSize(cube) - 1) <= 1e-9 &&
      humanPropSweepCollidersWidth({ ...cube, points: [] }) === Infinity &&
      humanPropSweepCollidersWidth(ball) === Infinity,
  );

  // 5. The thinnest.
  const { state } = await standingPerformanceState();
  const actor = state.people[0]!;
  const body = actor.performer.body;
  let least: number = Infinity;
  for (const segment of body.profile.segments)
    if (!/(Thumb|Index|Middle|Ring|Little)/.test(segment.bone))
      for (const shape of segment.shapes ?? [])
        least = Math.min(least, humanPropSweepCollidersSize(shape));
  const other: Pick<IHumanPerformanceState, "people"> = {
    people: [
      actor,
      { ...actor, performer: { ...actor.performer, subject: "other" } },
    ],
  };
  const amongOthers = prepareThinnest(other, "actor");
  const launcherOnly = prepareThinnest(state, "actor");
  TestValidator.predicate(
    "the thinnest collider",
    least < Infinity &&
      near(amongOthers([]), least) &&
      near(amongOthers([capsule]), Math.min(least, 0.1)) &&
      near(launcherOnly([box]), 0.2) &&
      launcherOnly([]) === Number.MAX_VALUE,
  );

  // 6. An initial contact is deferred only after an actual separating motion.
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const trajectory: IAutoMovieProjectile = {
    origin: zero,
    velocity: { x: 2, y: 0, z: 0 },
    gravity: zero,
  };
  const initial: IAutoMovieResolveContactEvents.IInitialContact = {
    weapon: {
      id: "moving-sphere",
      owner: "actor",
      radius: 0.125,
      position: (seconds: number): IAutoMovieVector3 => ({
        x: 2 * seconds,
        y: 0,
        z: 0,
      }),
    },
    start: 1,
    end: 2,
    stops: [],
    gap: 0,
    at: (seconds: number): number => 2 * (seconds - 1),
  };
  const options: IAutoMovieProjectileFirstContact.IOptions = {
    radius: 0.125,
    thickness: 0.25,
  };
  const out: IHumanPropSweepCollidersSurface = {
    normal: { x: 1, y: 0, z: 0 },
    velocity: zero,
  };
  function depart(
    contact: IAutoMovieResolveContactEvents.IInitialContact,
    surface: IHumanPropSweepCollidersSurface,
  ): IAutoMovieResolveContactEvents.IDeparture | undefined {
    return prepareSeparating(() => surface)(
      trajectory,
      options,
      contact,
    );
  }
  TestValidator.equals(
    "a clear scan step certifies departure",
    depart(initial, out),
    { kind: "clearance", time: 1.125 },
  );
  TestValidator.predicate(
    "the original contact remains without a separating certificate",
    depart(initial, { ...out, velocity: trajectory.velocity }) === undefined &&
      depart(initial, { ...out, normal: { x: -1, y: 0, z: 0 } }) ===
        undefined &&
      depart({ ...initial, at: (): number => 0 }, out) === undefined &&
      depart({ ...initial, at: (): number => Infinity }, out) === undefined,
  );
}

/** A shape at a place. */
function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { ...ORIGIN, position };
}

/** Whether a length is the expected one. */
function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= SIZE;
}

/** Whether a velocity is the expected one. */
function nearV(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= VELOCITY &&
    Math.abs(a.y - b.y) <= VELOCITY &&
    Math.abs(a.z - b.z) <= VELOCITY
  );
}
