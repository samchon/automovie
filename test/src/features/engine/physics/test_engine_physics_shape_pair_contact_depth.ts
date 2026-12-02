import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** How far a closed-form contact may miss its exact value, metres. */
const EXACT: number = 1e-12;

/**
 * Prepared queries measure exact round-shape contacts and signed gaps.
 *
 * Scenarios:
 *
 * 1. A 0.05 m sphere whose centre lies 0.022 m from the centre of a 0.1 m sphere: the distance
 *    is the centres' gap less both radii, the normal runs between the centres,
 *    and each witness lies on its own surface along it.
 * 2. A 0.05 m sphere whose centre lies inside a turned 0.2 x 0.3 x 0.4 m box: the
 *    depth is the radius plus the centre's distance to the nearest face, the
 *    normal is that face's, and the sphere's witness lies one radius from its
 *    centre along it.
 * 3. The same spheres at centre separations 0.125 m, 0.15 m and 0.175 m
 *    overlap, touch and separate along X. The ordered witnesses stay on X.
 */
export function test_engine_physics_shape_pair_contact_depth(): void {
  const first: IAutoMoviePhysicalShape = sphere(0.1);
  const second: IAutoMoviePhysicalShape = sphere(0.05);
  const contactAt = AutoMovieEnginePhysics.prepareShapePairContact(first, second);
  const distanceAt = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    first,
    second,
  );
  const origin: IAutoMovieRigidTransform = at({ x: 0, y: 0, z: 0 }, IDENTITY);
  const centre: IAutoMovieVector3 = { x: 0.02, y: 0.01, z: 0 };
  const nestedPose: IAutoMovieRigidTransform = at(centre, IDENTITY);
  const nested: IAutoMoviePhysicalShapePairContact =
    contactAt(origin, nestedPose);
  const gap: number = AutoMovieEngineVector3.length(centre);
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    centre,
    1 / gap,
  );
  TestValidator.predicate(
    "nested spheres meet in closed form",
    nclose(nested.distance, gap - 0.15, EXACT) &&
      nclose(distanceAt(origin, nestedPose), gap - 0.15, EXACT) &&
      vclose(nested.normal, normal, EXACT) &&
      vclose(nested.pointA, AutoMovieEngineVector3.scale(normal, 0.1), EXACT) &&
      vclose(
        nested.pointB,
        AutoMovieEngineVector3.addScaled(centre, normal, -0.05),
        EXACT,
      ),
  );

  // 2.
  const turned: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0.3, y: 0.8, z: 0.52 })(
      20,
    );
  const half: IAutoMovieVector3 = { x: 0.1, y: 0.15, z: 0.2 };
  const inside: IAutoMovieVector3 = { x: 0.07, y: 0.01, z: 0.003 };
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(turned),
    inside,
  );
  // The nearest face is the one the centre is least deep behind.
  const faces: [number, IAutoMovieVector3][] = (["x", "y", "z"] as const).map(
    (key: "x" | "y" | "z"): [number, IAutoMovieVector3] => [
      half[key] - Math.abs(local[key]),
      AutoMovieEngineQuaternion.rotateVector(turned, {
        x: 0,
        y: 0,
        z: 0,
        [key]: Math.sign(local[key]),
      }),
    ],
  );
  const [behind, face]: [number, IAutoMovieVector3] = faces.reduce(
    (
      best: [number, IAutoMovieVector3],
      next: [number, IAutoMovieVector3],
    ): [number, IAutoMovieVector3] => (next[0] < best[0] ? next : best),
  );
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "solid",
    kind: "box",
    halfExtents: half,
    transform: origin,
  };
  const boxedAt = AutoMovieEnginePhysics.prepareShapePairContact(second, box);
  const boxed: IAutoMoviePhysicalShapePairContact = boxedAt(
    at(inside, IDENTITY),
    at(origin.position, turned),
  );
  const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(face, -1);
  TestValidator.predicate(
    "a sphere centred inside a box meets it by the box's depth plus its radius",
    nclose(boxed.distance, -(behind + 0.05), EXACT) &&
      vclose(boxed.normal, outward, EXACT) &&
      vclose(
        boxed.pointA,
        AutoMovieEngineVector3.addScaled(inside, outward, 0.05),
        EXACT,
      ) &&
      vclose(
        boxed.pointB,
        AutoMovieEngineVector3.addScaled(inside, face, behind),
        EXACT,
      ),
  );

  for (const [x, expected] of [
    [0.125, -0.025],
    [0.15, 0],
    [0.175, 0.025],
  ] as const) {
    const pose: IAutoMovieRigidTransform = at({ x, y: 0, z: 0 }, IDENTITY);
    const signed: number = distanceAt(origin, pose);
    const contact: IAutoMoviePhysicalShapePairContact = contactAt(origin, pose);
    TestValidator.predicate(
      `sphere gap and ordered witnesses at centre separation ${x} m`,
      nclose(signed, expected, EXACT) &&
        nclose(contact.distance, expected, EXACT) &&
        (expected === 0 ||
          (Math.sign(signed) === Math.sign(expected) &&
            Math.sign(contact.distance) === Math.sign(expected))) &&
        vclose(contact.normal, { x: 1, y: 0, z: 0 }, EXACT) &&
        vclose(contact.pointA, { x: 0.1, y: 0, z: 0 }, EXACT) &&
        vclose(contact.pointB, { x: x - 0.05, y: 0, z: 0 }, EXACT),
    );
  }
}

/** The unturned rotation. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A pose. */
function at(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  return { position, rotation };
}

/** A sphere at its parent's origin. */
function sphere(radius: number): IAutoMoviePhysicalShape {
  return {
    id: "sphere",
    material: "solid",
    kind: "sphere",
    radius,
    transform: at({ x: 0, y: 0, z: 0 }, IDENTITY),
  };
}
