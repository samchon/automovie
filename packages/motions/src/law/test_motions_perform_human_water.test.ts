import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWater,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const RADIUS: number = 0.1;
const VOLUME: number = (4 / 3) * Math.PI * RADIUS ** 3;
const AREA: number = Math.PI * RADIUS ** 2;
const DENSITY: number = 1000;
const GRAVITY: number = 9.80665;
const SPHERE_DRAG: number = 0.47;
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const HEADING: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const WATER: IAutoMovieMotionHumanWater = { surface: 0 };

/**
 * Verify the public force, trim and stroke readers on one spherical segment.
 *
 * Scenarios:
 *
 * 1. Read a dry sphere, a quarter-diameter cap and a half-submerged sphere.
 * 2. Add fin drag face-on. Read edgewise motion and a dry fin.
 * 3. Read signed trim offsets for half displacement and refuse excess weight.
 * 4. Pull through water and through air. Compare the held tail with quadratic
 *    coasting and compare distance and speed on two stroke clocks.
 * 5. Refuse a stroke with zero duration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The one-sphere model fixes measurable force, trim, stroke and coast conditions in SI units.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareForces, prepareFloat and prepareStroke on a typed one-segment fixture and reads their public outputs.
 * @evidence contracts/development/testing.md#independent-expectations The spherical-cap polynomial yields immersion fractions 0, 5/32 and 1/2. Archimedes gives the trim and its sink limit. The ODE dv/dt = -k v² gives the held-tail oracle. Doubling the stroke's duration halves speed at corresponding distances.
 */
export async function test_motions_perform_human_water(): Promise<void> {
  const fixture: IAutoMovieMotionHumanBody =
    await humanFixtureBody("m-average");
  const body: IAutoMovieMotionHumanBody = sphere(fixture, 4);
  const forces: ReturnType<typeof AutoMovieMotionHumanWater.prepareForces> =
    AutoMovieMotionHumanWater.prepareForces(body, WATER);

  // JoltPhysics 7f019b736a52c6ab2585583d588308cd50615292,
  // Jolt/Physics/Collision/Shape/SphereShape.cpp, SphereShape::GetSubmergedVolume.
  for (const [height, immersed] of [
    [0, 1 / 2],
    [2 * RADIUS, 0],
    [RADIUS / 2, 5 / 32],
  ] as const) {
    const sum: IAutoMovieMotionHumanWater.ISum = forces(
      preparePosed(height)(),
      HEADING,
    );
    TestValidator.predicate(
      `immersed fraction at height ${height}`,
      nclose(sum.volume, VOLUME, 1e-12) &&
        nclose(sum.submerged, immersed * VOLUME, 1e-12) &&
        vclose(
          sum.buoyancy,
          { ...ZERO, y: DENSITY * GRAVITY * immersed * VOLUME },
          1e-9,
        ) &&
        vclose(
          sum.drag,
          { ...ZERO, x: -0.5 * DENSITY * SPHERE_DRAG * AREA * immersed },
          1e-9,
        ),
    );
  }

  const fins: number = 0.02;
  const finned: ReturnType<typeof AutoMovieMotionHumanWater.prepareForces> =
    AutoMovieMotionHumanWater.prepareForces(body, { ...WATER, fins });
  const sinking: IAutoMovieVector3 = { x: 0, y: -2, z: 0 };
  const wet: IAutoMovieResolvedBones = preparePosed(-1)();
  const plainDrag: IAutoMovieVector3 = forces(wet, sinking).drag;
  const finForce: number = 0.5 * DENSITY * 1.17 * fins * 2 ** 2;
  TestValidator.predicate(
    "submerged face-on fin drag",
    vclose(
      finned(wet, sinking).drag,
      { ...plainDrag, y: plainDrag.y + finForce },
      1e-9,
    ),
  );
  TestValidator.predicate(
    "edgewise or dry fin",
    vclose(finned(wet, HEADING).drag, forces(wet, HEADING).drag, 1e-12) &&
      vclose(finned(preparePosed(-1, 1)(), sinking).drag, plainDrag, 1e-12),
  );

  const surface: number = 0.25;
  const density: number = 800;
  const water: IAutoMovieMotionHumanWater = { surface, density };
  const trim: ReturnType<typeof AutoMovieMotionHumanWater.prepareFloat> =
    AutoMovieMotionHumanWater.prepareFloat(
      sphere(fixture, (density * VOLUME) / 2),
      water,
    );
  const raised: IAutoMovieResolvedBones = preparePosed(1)();
  const down: number | null = trim(raised);
  const up: number | null = trim(wet);
  TestValidator.predicate(
    "half displacement meets weight at the authored plane",
    down !== null &&
      up !== null &&
      nclose(down, surface - 1, 1e-6) &&
      nclose(up, surface + 1, 1e-6),
  );
  TestValidator.equals(
    "full displacement cannot support twice the water mass",
    AutoMovieMotionHumanWater.prepareFloat(
      sphere(fixture, 2 * density * VOLUME),
      water,
    )(raised),
    null,
  );

  const stroke: ReturnType<typeof AutoMovieMotionHumanWater.prepareStroke> =
    AutoMovieMotionHumanWater.prepareStroke(body, WATER);
  const wetStroke: IAutoMovieIntegrateMotionTrajectory.ITrajectory = stroke({
    direction: HEADING,
    duration: 1,
    bonesAt: preparePull(-1, 1),
  });
  const slowStroke: IAutoMovieIntegrateMotionTrajectory.ITrajectory = stroke({
    direction: HEADING,
    duration: 2,
    bonesAt: preparePull(-1, 2),
  });
  const dryStroke: IAutoMovieIntegrateMotionTrajectory.ITrajectory = stroke({
    direction: HEADING,
    duration: 1,
    bonesAt: preparePull(1, 1),
  });
  const finish: IAutoMovieIntegrateMotionTrajectory.IState = wetStroke.at(1);
  const coast: IAutoMovieIntegrateMotionTrajectory.IState = wetStroke.at(0.5);
  const slow: IAutoMovieIntegrateMotionTrajectory.IState = slowStroke.at(2);
  const dry: IAutoMovieIntegrateMotionTrajectory.IState = dryStroke.at(1);
  const speed: number = coast.x[1]!;
  // rowingphysics 409967820baefdd22ec6b9d77e39120f45385802,
  // rowingphysics/row_functions.py, drag_eq with constantdrag=1.
  const k: number = (0.5 * DENSITY * SPHERE_DRAG * AREA) / body.profile.mass;
  TestValidator.predicate(
    "a backward pull accelerates forward only under water",
    speed > 0 && nclose(dry.x[0]!, 0, 1e-12) && nclose(dry.x[1]!, 0, 1e-12),
  );
  TestValidator.predicate(
    "the held tail coasts under quadratic drag",
    nclose(finish.x[1]!, speed / (1 + k * speed * 0.5), 1e-6) &&
      nclose(finish.x[0]! - coast.x[0]!, Math.log1p(k * speed * 0.5) / k, 1e-6),
  );
  TestValidator.predicate(
    "duration rescales the speed on the stroke clock",
    slowStroke.end === 2 &&
      nclose(slow.x[0]!, finish.x[0]!, 1e-6) &&
      nclose(slow.x[1]!, finish.x[1]! / 2, 1e-6),
  );
  let refusal: unknown;
  try {
    stroke({ direction: HEADING, duration: 0, bonesAt: preparePull(-1, 1) });
  } catch (error) {
    refusal = error;
  }
  TestValidator.predicate(
    "a stroke needs a positive duration",
    refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "parameter" &&
      refusal.axis === "duration",
  );
}

/** Replace the fixture's load-bearing volume with one sphere on a hand. */
function sphere(
  body: IAutoMovieMotionHumanBody,
  mass: number,
): IAutoMovieMotionHumanBody {
  const inertia: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  return {
    ...body,
    profile: {
      ...body.profile,
      mass,
      centerOfMass: ZERO,
      joints: [],
      collisionExclusions: [],
      segments: [
        {
          bone: "leftHand",
          neutral: { position: ZERO, rotation: IDENTITY },
          mass,
          centerOfMass: ZERO,
          inertia,
          inertiaRotation: IDENTITY,
          shapes: [
            {
              id: "ball",
              material: body.profile.materials[0]!.id,
              transform: { position: ZERO, rotation: IDENTITY },
              kind: "sphere",
              radius: RADIUS,
            },
          ],
        },
      ],
    },
    massModel: {
      mass,
      segments: [
        {
          bone: "leftHand",
          mass,
          point: ZERO,
          inertia,
          axes: IDENTITY,
        },
      ],
    },
  };
}

/** Bind the hand and sole heights before moving the hand along the heading. */
function preparePosed(
  height: number,
  footHeight: number = -1,
): (x?: number) => IAutoMovieResolvedBones {
  const handSlot: number = AutoMovieEngineBoneIndex.leftHand;
  const footSlot: number = AutoMovieEngineBoneIndex.leftFoot;
  const foot: IAutoMovieResolvedBone = {
    bone: "leftFoot",
    localRotation: IDENTITY,
    worldPosition: { x: 0, y: footHeight, z: 0 },
    worldRotation: IDENTITY,
  };
  return (x: number = 0): IAutoMovieResolvedBones => {
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    bones[handSlot] = {
      bone: "leftHand",
      localRotation: IDENTITY,
      worldPosition: { x, y: height, z: 0 },
      worldRotation: IDENTITY,
    };
    bones[footSlot] = foot;
    return bones;
  };
}

/** Move the hand backward with stops, then hold it for the coast. */
function preparePull(
  height: number,
  duration: number,
): (t: number) => IAutoMovieResolvedBones {
  const inversePullDuration: number = 3 / duration;
  const pose: ReturnType<typeof preparePosed> = preparePosed(height);
  return (t: number): IAutoMovieResolvedBones => {
    const u: number = Math.min(t * inversePullDuration, 1);
    return pose(-0.25 * u * u * (3 - 2 * u));
  };
}
