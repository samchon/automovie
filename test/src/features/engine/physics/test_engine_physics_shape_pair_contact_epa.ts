import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

const EXACT: number = 1e-12;
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform = {
  position: ORIGIN,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * EPA measures overlap and returns a witness on each of the contacting
 * surfaces.
 *
 * Scenarios:
 *
 * 1. Two pairs of equally turned boxes have different overlap axes. The nearest
 *    support plane gives the depth and both witnesses lie on their own box
 *    rather than outside a coplanar triangle's footprint.
 * 2. A pair of turned hulls made of box corners, with repeated vertices, has
 *    touching faces and then a picometre of separation or overlap.
 * 3. A capsule centred in a thin box has antipodal support. Test both a tilted
 *    capsule in a horizontal slab and a slab-capsule pair turned together.
 * 4. Two diagonally separated boxes read several candidate wires, sharing the
 *    target pose across them while retaining the analytic gap and witnesses.
 * 5. Internally bound wire and support frames share their placement for two
 *    nested boxes with local poses. Direct contact honors custom support
 *    placement on both sides.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe the turned geometry, touch boundary, and centred capsules.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public shape-pair contact and checks signed distance, world witnesses and pose reads with supplied bounds.
 * @evidence contracts/development/testing.md#independent-expectations The box overlaps and diagonal gap follow from their axis intervals and a centred capsule's depth is the slab half thickness plus its axial reach and rounding radius. The bound pair reuses exactly two world placements from its wire scan, one per EPA source.
 */
export function test_engine_physics_shape_pair_contact_epa(): void {
  const turnAboutDiagonal: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 2, z: 3 });
  const turn: IAutoMovieRigidTransform = {
    position: ORIGIN,
    rotation: turnAboutDiagonal(35),
  };
  for (const [halfA, halfB, position] of [
    [
      { x: 1, y: 1.1, z: 0.4 },
      { x: 0.3, y: 0.6, z: 0.4 },
      { x: -0.3, y: 0.1, z: 0.1 },
    ],
    [
      { x: 1, y: 0.2, z: 0.5 },
      { x: 0.2, y: 0.4, z: 1 },
      { x: -0.5, y: -0.3, z: -0.9 },
    ],
  ] as const) {
    const other: IAutoMovieRigidTransform = { ...turn, position };
    const offset: IAutoMovieVector3 = local(turn, position);
    const depth: number = Math.min(
      halfA.x + halfB.x - Math.abs(offset.x),
      halfA.y + halfB.y - Math.abs(offset.y),
      halfA.z + halfB.z - Math.abs(offset.z),
    );
    const contactAt = AutoMovieEnginePhysics.prepareShapePairContact(
      box(halfA),
      box(halfB),
    );
    const contact: IAutoMoviePhysicalShapePairContact = contactAt(turn, other);
    TestValidator.predicate(
      "the turned boxes have the least axial overlap with two surface witnesses",
      nclose(contact.distance, -depth, EXACT) &&
        nclose(boxGap(local(turn, contact.pointA), halfA), 0, EXACT) &&
        nclose(boxGap(local(other, contact.pointB), halfB), 0, EXACT) &&
        projects(contact),
    );
  }

  const first: IAutoMoviePhysicalShape = hull({ x: 1.07, y: 0.5, z: 0.27 });
  const second: IAutoMoviePhysicalShape = hull({ x: 0.5, y: 0.61, z: 0.68 });
  const hullContactAt = AutoMovieEnginePhysics.prepareShapePairContact(
    first,
    second,
  );
  for (const distance of [0, -EXACT, EXACT]) {
    const other: IAutoMovieRigidTransform = {
      ...turn,
      position: AutoMovieEngineQuaternion.rotateVector(turn.rotation, {
        x: 1.57 + distance,
        y: 0.04,
        z: -0.09,
      }),
    };
    const contact: IAutoMoviePhysicalShapePairContact =
      hullContactAt(turn, other);
    TestValidator.predicate(
      "touching turned hulls retain their signed contact across the boundary",
      nclose(contact.distance, distance, EXACT * 0.01) &&
        (distance === 0 || Math.sign(contact.distance) === Math.sign(distance)),
    );
  }

  const slab: IAutoMoviePhysicalShapeBox = box({
    x: 0.035,
    y: 0.004,
    z: 0.075,
  });
  const slabContact = AutoMovieEnginePhysics.prepareShapeContact(slab);
  const tilted: IAutoMovieRigidTransform = {
    ...IDENTITY,
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
      30,
    ),
  };
  const together: IAutoMovieRigidTransform = {
    position: ORIGIN,
    rotation: turnAboutDiagonal(5),
  };
  for (const [pose, capsulePose, halfLength, reach] of [
    [IDENTITY, tilted, 0.004, Math.cos(Math.PI / 6)],
    [together, together, 0.008, 1],
  ] as const) {
    const radius: number = 0.006;
    const capsuleContact = AutoMovieEnginePhysics.prepareShapeContact({
      id: "capsule",
      kind: "capsule",
      material: "solid",
      transform: IDENTITY,
      halfLength,
      radius,
    });
    const contact: IAutoMoviePhysicalShapePairContact =
      AutoMovieEnginePhysics.readShapePairContact(
        slabContact,
        capsuleContact,
        pose,
        capsulePose,
      );
    const point: IAutoMovieVector3 = local(capsulePose, contact.pointB);
    TestValidator.predicate(
      "a centred capsule clears the slab by its half thickness and capsule reach",
      nclose(
        contact.distance,
        -(slab.halfExtents.y + halfLength * reach + radius),
        EXACT,
      ) &&
        nclose(
          boxGap(local(pose, contact.pointA), slab.halfExtents),
          0,
          EXACT,
        ) &&
        nclose(
          Math.hypot(
            point.x,
            Math.max(0, Math.abs(point.y) - halfLength),
            point.z,
          ),
          radius,
          EXACT,
        ) &&
        projects(contact),
    );
  }

  const unitBox = AutoMovieEnginePhysics.prepareShapeContact(
    box({ x: 1, y: 1, z: 1 }),
  );
  const offsetBox: IAutoMovieRigidTransform = {
    ...IDENTITY,
    position: { x: 0, y: 3, z: 3 },
  };
  const placedBounds = [
    unitBox.bounds(IDENTITY),
    unitBox.bounds(offsetBox),
  ] as const;
  let positionReads: number = 0;
  const observedBox: IAutoMovieRigidTransform = {
    get position(): IAutoMovieVector3 {
      ++positionReads;
      return offsetBox.position;
    },
    rotation: offsetBox.rotation,
  };
  const separated: IAutoMoviePhysicalShapePairContact =
    AutoMovieEnginePhysics.readShapePairContact(
      unitBox,
      unitBox,
      IDENTITY,
      observedBox,
      placedBounds,
    );
  TestValidator.predicate(
    "the two one-metre axis gaps give a diagonal witness",
    nclose(separated.distance, Math.SQRT2, EXACT) &&
      nclose(separated.pointA.y, 1, EXACT) &&
      nclose(separated.pointA.z, 1, EXACT) &&
      nclose(separated.pointB.y, 2, EXACT) &&
      nclose(separated.pointB.z, 2, EXACT) &&
      projects(separated),
  );
  TestValidator.predicate(
    "the offset pose is placed at most once as a source and once as a target",
    positionReads <= 2,
  );

  const localFrame: IAutoMovieRigidTransform = {
    position: { x: -0.1, y: 0.2, z: 0.15 },
    rotation: turnAboutDiagonal(-20),
  };
  const outer: IAutoMoviePhysicalShapeBox = {
    ...box({ x: 0.8, y: 0.6, z: 0.4 }),
    transform: localFrame,
  };
  const inner: IAutoMoviePhysicalShapeBox = {
    ...box({ x: 0.35, y: 0.3, z: 0.2 }),
    transform: localFrame,
  };
  const inside: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(turn.rotation, localFrame.rotation),
    { x: 0.1, y: 0.15, z: 0.05 },
  );
  let worldReads: number = 0;
  const observed = (position: IAutoMovieVector3): IAutoMovieRigidTransform => ({
    get position(): IAutoMovieVector3 {
      ++worldReads;
      return position;
    },
    rotation: turn.rotation,
  });
  const outerPose: IAutoMovieRigidTransform = observed(ORIGIN);
  const innerPose: IAutoMovieRigidTransform = observed(inside);
  const boundContact: IAutoMoviePhysicalShapePairContact =
    AutoMovieEnginePhysics.prepareShapePairContact(outer, inner)(
      outerPose,
      innerPose,
    );
  const boundReads: number = worldReads;

  const outerContact = AutoMovieEnginePhysics.prepareShapeContact(outer);
  const innerContact = AutoMovieEnginePhysics.prepareShapeContact(inner);
  let suppliedPlacements: number = 0;
  worldReads = 0;
  const directContact: IAutoMoviePhysicalShapePairContact =
    AutoMovieEnginePhysics.readShapePairContact(
      {
        ...outerContact,
        place: (pose: IAutoMovieRigidTransform) => {
          ++suppliedPlacements;
          return outerContact.place(pose);
        },
      },
      {
        ...innerContact,
        place: (pose: IAutoMovieRigidTransform) => {
          ++suppliedPlacements;
          return innerContact.place(pose);
        },
      },
      outerPose,
      innerPose,
    );
  TestValidator.equals(
    "the supplied EPA placements both run",
    suppliedPlacements,
    2,
  );
  TestValidator.equals(
    "the bound pair reuses both wire frames in EPA",
    boundReads,
    worldReads - 2,
  );
  TestValidator.predicate(
    "both paths use the same depth, normal and surface points",
    nclose(boundContact.distance, -0.55, EXACT) &&
      nclose(directContact.distance, -0.55, EXACT) &&
      vclose(boundContact.normal, directContact.normal, EXACT) &&
      vclose(boundContact.pointA, directContact.pointA, EXACT) &&
      vclose(boundContact.pointB, directContact.pointB, EXACT) &&
      projects(boundContact),
  );
}

function local(
  pose: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(pose.rotation),
    AutoMovieEngineVector3.subtract(point, pose.position),
  );
}

function boxGap(point: IAutoMovieVector3, half: IAutoMovieVector3): number {
  return Math.max(
    Math.abs(point.x) - half.x,
    Math.abs(point.y) - half.y,
    Math.abs(point.z) - half.z,
  );
}

function projects(contact: IAutoMoviePhysicalShapePairContact): boolean {
  return vclose(
    AutoMovieEngineVector3.subtract(contact.pointB, contact.pointA),
    AutoMovieEngineVector3.scale(contact.normal, contact.distance),
    EXACT,
  );
}

function box(halfExtents: IAutoMovieVector3): IAutoMoviePhysicalShapeBox {
  return {
    id: "box",
    kind: "box",
    material: "solid",
    transform: IDENTITY,
    halfExtents,
  };
}

function hull(half: IAutoMovieVector3): IAutoMoviePhysicalShapeHull {
  const signs: readonly number[] = [-1, 1];
  const points: IAutoMovieVector3[] = signs.flatMap((x) =>
    signs.flatMap((y) =>
      signs.map((z) => ({ x: x * half.x, y: y * half.y, z: z * half.z })),
    ),
  );
  return {
    id: "hull",
    kind: "hull",
    material: "solid",
    transform: IDENTITY,
    points: [...points, points[0]!, { ...points[3]! }],
  };
}
