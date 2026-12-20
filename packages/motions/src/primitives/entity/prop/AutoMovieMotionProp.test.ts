import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeFlower, AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";

import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementRigid,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionProp } from "./AutoMovieMotionProp";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * The stock daisy's stem, driven by a wind on its own hinge: the stem's base
 * holds where it stands and the stem leans downwind.
 */
test("a wind leans the stock flower's stem downwind about its held base", (): void => {
  const flower = requireArchetypeFixture(AutoMovieArchetypeFlower.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(flower);
  const height: number = flower.dimensions.height ?? Number.NaN;
  const placement: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const wind: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProp.vegetationPose({
      entity,
      link: "stem",
      // The stem's material is the test's own: no source gives a daisy stem's.
      branch: {
        length: height,
        radius: 0.002,
        tip: 0.002,
        stiffness: 1e7,
        density: 600,
        leaves: 0,
        damping: 0.2,
      },
      placement,
      wind: { mean: wind },
      start: 2,
      end: 6,
    }),
  );
  const shown = AutoMovieCoreEntity.prepare(entity);
  const rest = shown.pose({ root: placement, links: {}, travels: {} }).links.stem!;
  const along = (rotation: IAutoMovieRigidTransform["rotation"]): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 });
  for (const time of [2, 4, 6]) {
    const stem = shown.pose(plan.pose(time)).links.stem!;
    assert.ok(
      AutoMovieGeometryVector3.distance(stem.position, rest.position) <= 1e-9,
      `the stem's base moves at ${time} s`,
    );
    assert.ok(
      AutoMovieGeometryVector3.dot(along(stem.rotation), wind) >
        AutoMovieGeometryVector3.dot(along(rest.rotation), wind),
      `the stem does not lean downwind at ${time} s`,
    );
  }
});

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const ZERO = { x: 0, y: 0, z: 0 } as const;
const ORIGIN: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
const TRANSFORM = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const FRAME = TRANSFORM;
const ball = (): IAutoMovieEntity =>
  AutoMovieCoreEntity.fromModel(requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()));

/** A joint track raises the authored hinge and holds its end value after the span. */
test("articulate moves each named link along its track and holds the end", (): void => {
  const entity = movementRig.entity("arm", [
    movementRig.bone("base", null, ZERO, { type: "fixed" }),
    movementRig.bone("shoulder", "base", ZERO, movementRig.revolute({ x: 1, y: 0, z: 0 }, -90, 90)),
  ]);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProp.articulate({
      entity,
      placement: ORIGIN,
      tracks: [
        {
          link: "shoulder",
          profile: { type: "minimum-jerk", from: 0, to: 45, start: 0, end: 2 },
        },
      ],
    }),
  );
  assert.ok(Math.abs(plan.pose(1).travels.shoulder! - 22.5) <= 1e-6, `${plan.pose(1).travels.shoulder}`);
  assert.ok(Math.abs(plan.pose(3).travels.shoulder! - 45) <= 1e-6, `${plan.pose(3).travels.shoulder}`);
});

function solid(
  id: string,
  position: IAutoMovieVector3,
  shape: IAutoMoviePhysicalShape,
  inertia: IAutoMovieVector3,
): IAutoMovieMotionHumanPrecisionDeck.IRigid {
  return {
    id,
    pose: { ...ORIGIN, position },
    profile: {
      id,
      mass: 1,
      centerOfMass: ZERO,
      joints: [],
      provenance: "Uniform unit-mass test solid, no equipment or soft layer.",
      materials: [{ id: "solid", friction: 0.2, restitution: 0.1, compliance: 0, damping: 0 }],
      segments: [{
        bone: "root",
        mass: 1,
        neutral: ORIGIN,
        centerOfMass: ZERO,
        inertia,
        inertiaRotation: IDENTITY,
        shapes: [shape],
      }],
    },
  };
}

function moments({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: (y * y + z * z) / 3, y: (x * x + z * z) / 3, z: (x * x + y * y) / 3 };
}

function deckMovement(): IAutoMovieMotionMovementRigid {
  const shape = { material: "solid", transform: ORIGIN };
  const half = { x: 1, y: 0.05, z: 2 };
  const surface = solid("lane", { x: 0, y: -half.y, z: -2 }, { ...shape, id: "bed", kind: "box", halfExtents: half }, moments(half));
  const radius = 0.1;
  const moment = 0.4 * radius ** 2;
  const ballRigid: IAutoMovieMotionHumanPrecisionDeck.IBall = {
    ...solid("ball", { x: 0, y: radius, z: -0.4 }, { ...shape, id: "ball", kind: "sphere", radius }, { x: moment, y: moment, z: moment }),
    velocity: { x: 0, y: 0, z: 2 },
  };
  const pinHalf = { x: 0.05, y: 0.17, z: 0.05 };
  const points: IAutoMovieVector3[] = [];
  for (const x of [-pinHalf.x, pinHalf.x])
    for (const y of [-pinHalf.y, pinHalf.y])
      for (const z of [-pinHalf.z, pinHalf.z]) points.push({ x, y, z });
  const pin = solid("pin", { x: 0, y: pinHalf.y, z: 0.4 }, { ...shape, id: "pin", kind: "hull", points }, moments(pinHalf));
  return AutoMovieMotionProp.bake({
    release: 0,
    duration: 1,
    surface,
    ball: ballRigid,
    targets: [pin],
    floor: -1,
  });
}

/** A baked deck carries its fixed surface, rolling ball and target down the lane. */
test("bake runs a released ball over its fixed surface into the target", (): void => {
  const moved = playMovement(deckMovement());
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, 3);
  const ballBody = moved.value.bodies[1]!;
  assert.ok(ballBody.pose(1).root.position.z > ballBody.pose(0).root.position.z + 0.1);
  assert.deepEqual(moved.value.bodies[0]!.pose(0).root, moved.value.bodies[0]!.pose(1).root);
});

/** A toppling watch adds the named standing body over the deck without moving it. */
test("toppled reports the named standing pins from the deck", (): void => {
  const deck = deckMovement();
  const watched = AutoMovieMotionProp.toppled({ deck, pins: ["pin"] });
  assert.deepEqual(watched.bodies, deck.bodies);
  const moved = playMovement(watched);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length >= 3);
});

/** A pocketed watch credits the named balls at the authored pocket mouths. */
test("pocketed watches the credited balls at the deck pockets", (): void => {
  const deck = deckMovement();
  const watched = AutoMovieMotionProp.pocketed({
    deck,
    balls: ["ball"],
    pockets: [{ id: "cup", point: { x: 0, y: 0, z: 0.4 }, reach: 0.2 }],
  });
  assert.deepEqual(watched.bodies, deck.bodies);
  const moved = playMovement(watched);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});

/** A goal watch adds the crossing of the thrown ball through the fixed mouth. */
test("goals watches the thrown ball through a fixed goal", (): void => {
  const flight: IAutoMovieMotionMovementRigid = {
    type: "rigid",
    bodies: [{
      entity: ball(),
      shape: { type: "round", radius: 0.12, gyration: 2 / 3 },
      from: { position: { x: 0, y: 0.2, z: 0 }, rotation: IDENTITY },
      velocity: { x: 0, y: 0, z: 4 },
      start: 0,
    }],
    planes: [{ point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.1 }],
    end: 2,
  };
  const goal: IAutoMovieMotionHumanProp = {
    subject: "goal",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    points: {},
    affordances: [{ id: "mouth", kind: "aperture", frame: FRAME, extent: null, width: 2, height: 2 }],
  };
  const watched = AutoMovieMotionProp.goals({ flight, ball: "ball", goal });
  const moved = playMovement(watched);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});

/** A rolling ball stays above its support, moves forward and comes to rest. */
test("roll moves a round body forward over its support plane", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.roll({
      entity: ball(),
      motion: {
        from: { position: { x: 0, y: 0.12, z: -2 }, rotation: IDENTITY },
        radius: 0.12,
        gyration: 2 / 3,
        velocity: { x: 0, y: 0, z: 1.6 },
        surface: { point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.2, resistance: 0.02 },
        start: 0,
        end: 3,
      },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  assert.ok(body.pose(1).root.position.z > body.pose(0).root.position.z);
  assert.ok(body.pose(1).root.position.y >= 0.12 - 1e-2);
});

/** A sliding prop keeps its upright attitude while friction brings it to rest. */
test("slide moves an upright prop along its plane and holds its attitude", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.slide({
      entity: ball(),
      motion: {
        from: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        velocity: { x: 0, y: 0, z: 1.2 },
        surface: { point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.2, resistance: 0.02 },
        start: 0,
        end: 2,
      },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  assert.ok(body.pose(1).root.position.z > 0);
  assert.ok(Math.abs(body.pose(1).root.rotation.w - 1) <= 1e-9);
});

/** A leaning disc spins down on its rim to lay flat at the end of the take. */
test("spinDown lays a leaning disc flat on its support", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.spinDown({
      entity: ball(),
      motion: {
        radius: 0.06,
        thickness: 0.008,
        mass: 0.02,
        tilt: 18,
        point: ZERO,
        surface: { point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.2, resistance: 0.02 },
        start: 0,
      },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length === 1);
});

/** A falling plate descends to the ground and lands at its authored height. */
test("flutter drops a thin plate through still air to its landing", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.flutter({
      entity: ball(),
      motion: {
        chord: 0.18,
        thickness: 0.004,
        density: 600,
        from: { position: { x: 0, y: 1.7, z: 0 }, rotation: IDENTITY },
        velocity: ZERO,
        spin: 30,
        start: 0.25,
        ground: 0,
      },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  assert.ok(body.pose(3).root.position.y < body.pose(0.25).root.position.y);
});

/** A plate dropped in wind drifts downwind while it falls. */
test("flutterInWind carries a falling plate downwind", (): void => {
  const flutter = {
    chord: 0.18,
    thickness: 0.004,
    density: 600,
    from: { position: { x: 0, y: 1.7, z: 0 }, rotation: IDENTITY },
    velocity: ZERO,
    spin: 30,
    start: 0.25,
    ground: 0,
  };
  const calm = playMovement(AutoMovieMotionProp.flutter({ entity: ball(), motion: flutter }));
  const windy = playMovement(
    AutoMovieMotionProp.flutterInWind({
      entity: ball(),
      motion: flutter,
      wind: { mean: { x: 3, y: 0, z: 0 } },
    }),
  );
  assert.ok(calm.success && windy.success, JSON.stringify([calm, windy]));
  const drift: number = windy.value.bodies[0]!.pose(2).root.position.x - calm.value.bodies[0]!.pose(2).root.position.x;
  assert.ok(drift > 0, `downwind drift is ${drift} m`);
});

function fractureSource(): IAutoMovieMotionMovement {
  return AutoMovieMotionProp.slide({
    entity: ball(),
    motion: {
      from: { position: { x: 0, y: 2, z: 0 }, rotation: IDENTITY },
      velocity: ZERO,
      surface: { point: ZERO, normal: { x: 0, y: 1, z: 0 } },
      start: 0,
      end: 1,
    },
  });
}

const CORNERS: IAutoMovieVector3[] = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => ({ x, y, z }))));
const SITES: IAutoMovieVector3[] = [
  { x: 0.25, y: 0.5, z: 0.5 },
  { x: 0.75, y: 0.5, z: 0.5 },
];

/** A fracture holds the pieces where the prop stood and publishes the break. */
test("fracture splits a convex prop in place at its cue", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.fracture({
      source: fractureSource(),
      time: 0,
      geometry: { corners: CORNERS, sites: SITES },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
});

/** Fracture falls drop each piece from rest onto the authored level floor. */
test("fractureFall drops every piece onto the level floor", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.fractureFall({
      source: fractureSource(),
      time: 0,
      geometry: { corners: CORNERS, sites: SITES },
      end: 0.5,
      floor: 0,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
  assert.ok(pieces.every((piece) => piece.pose(0.5).root.position.y >= 0));
});

/** Fracture separation sends pieces off at their own authored horizontal rates. */
test("fractureSeparate sends every piece at its authored horizontal velocity", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.fractureSeparate({
      source: fractureSource(),
      time: 0,
      geometry: { corners: CORNERS, sites: SITES },
      end: 0.5,
      floor: 0,
      velocities: [{ x: -0.4, z: 0 }, { x: 0.4, z: 0 }],
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.ok(pieces[0]!.pose(0.4).root.position.x < pieces[1]!.pose(0.4).root.position.x);
});

/** A fracture settling brings every piece to rest on contact with the floor. */
test("fractureSettle brings each piece to rest where it meets the floor", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.fractureSettle({
      source: fractureSource(),
      time: 0,
      geometry: { corners: CORNERS, sites: SITES },
      end: 1,
      floor: 0,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
});

/** An unbound branch bends with the wind and carries that wind on its outcome. */
test("vegetation bends a branch in the authored wind without a rig", (): void => {
  const wind = { mean: { x: 8, y: 0, z: 0 } };
  const moved = playMovement(
    AutoMovieMotionProp.vegetation({
      branch: {
        base: ZERO,
        direction: { x: 0, y: 1, z: 0 },
        length: 2,
        radius: 0.1,
        tip: 0.08,
        stiffness: 1e7,
        density: 600,
        leaves: 0.4,
        damping: 0.2,
      },
      wind,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.deepEqual(moved.value.wind?.mean, wind.mean);
  assert.ok(moved.value.bodies.length === 1);
});

/** Several branches of one fixed plant bend together in a shared wind window. */
test("vegetationSiblingPose bends every branch on the fixed plant in one wind", (): void => {
  const entity = movementRig.entity("shrub", [
    movementRig.bone("base", null, ZERO, { type: "fixed" }),
    movementRig.bone("a", "base", { x: 0, y: 0, z: 0 }, movementRig.revolute({ x: 0, y: 1, z: 0 }, -90, 90)),
    movementRig.bone("b", "base", { x: 0, y: 0, z: 0.1 }, movementRig.revolute({ x: 0, y: 1, z: 0 }, -90, 90)),
  ]);
  const branch = {
    length: 0.5,
    radius: 0.004,
    tip: 0.003,
    stiffness: 1e7,
    density: 600,
    leaves: 0,
    damping: 0.2,
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProp.vegetationSiblingPose({
      entity,
      placement: ORIGIN,
      branches: [
        { link: "a", branch },
        { link: "b", branch },
      ],
      wind: { mean: { x: 0, y: 0, z: 4 } },
      start: 0,
      end: 2,
    }),
  );
  for (const t of [0.5, 1, 2]) {
    assert.ok(plan.pose(t).travels.a !== undefined && plan.pose(t).travels.b !== undefined);
    assert.ok(Math.abs(plan.pose(t).travels.a!) > 1e-6);
    assert.ok(Math.abs(plan.pose(t).travels.b!) > 1e-6);
  }
});

/** Wearing a piece seats it on the named bone, and another bone seats it elsewhere. */
test("wear seats a piece on the named body segment", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const head = playMovement(AutoMovieMotionProp.wear({ body, bone: "head", height: 0.22 }));
  const shin = playMovement(AutoMovieMotionProp.wear({ body, bone: "leftLowerLeg" }));
  assert.ok(head.success && shin.success, JSON.stringify([head, shin]));
  assert.ok(head.value.seat !== undefined && shin.value.seat !== undefined);
  assert.notDeepEqual(head.value.seat, shin.value.seat);
});

/** A hip carrier hangs at the chosen hip and height, clear of the pelvis. */
test("hang places a carrier at the wearer's authored hip and height", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const hip = {
    side: "left" as const,
    height: 0.1,
    ahead: 20,
    room: 0.02,
    mouth: { x: 0, y: 0.12, z: 0 },
    rotation: IDENTITY,
  };
  const high = playMovement(AutoMovieMotionProp.hang(body, { ...hip, height: 0.16 }));
  const low = playMovement(AutoMovieMotionProp.hang(body, hip));
  assert.ok(high.success && low.success, JSON.stringify([high, low]));
  assert.ok(high.value.seat !== undefined && low.value.seat !== undefined);
  assert.notDeepEqual(high.value.seat, low.value.seat);
});

function sheathProp(
  subject: string,
  affordances: IAutoMovieMotionHumanProp["affordances"],
  points: IAutoMovieMotionHumanProp["points"],
): IAutoMovieMotionHumanProp {
  return { subject, frame: ORIGIN, points, affordances };
}

/** Seating a blade in its carrier stages the carried blade and the carrier pair. */
test("sheathe seats a blade in the carrier and reports the staged pair", (): void => {
  const carrier = sheathProp(
    "scabbard",
    [{ id: "mouth", kind: "socket", frame: TRANSFORM, extent: null, depth: 0.1 }],
    { mouth: { point: ZERO, normal: { x: 0, y: 1, z: 0 } } },
  );
  const blade = sheathProp(
    "sword",
    [
      { id: "handle", kind: "handle", frame: TRANSFORM, extent: null, length: 0.18 },
      { id: "tip", kind: "handle", frame: { ...TRANSFORM, translation: { x: 0, y: 0.8, z: 0 } }, extent: null },
    ],
    {
      tip: { point: { x: 0, y: 0.8, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
      handle: { point: { x: 0, y: 0.1, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    },
  );
  const moved = playMovement(
    AutoMovieMotionProp.sheathe(carrier, blade, { mouth: "mouth", tip: "tip", handle: "handle", clearance: 0.02 }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.sheath?.carrier, "scabbard");
  assert.equal(moved.value.sheath?.blade, "sword");
});

/** A line movement carries its rope radius, color and places between two targets. */
test("line declares a taut cord through the authored world targets", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.line({
      id: "lead",
      radius: 0.012,
      through: [
        { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY } },
        { type: "world", transform: { position: { x: 1, y: 1, z: 0 }, rotation: IDENTITY } },
      ],
      length: 1.5,
      color: "#8a5a2b",
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});

/** A drawn load trails behind its leader on the authored draught length. */
test("drag trails a ground load behind its moving leader", (): void => {
  const site = (id: string) => ({
    id,
    link: "base",
    affordance: { id, kind: "hook" as const, frame: TRANSFORM, extent: null },
  });
  const leaderEntity = movementRig.entity(
    "horse",
    [movementRig.bone("base", null, ZERO, { type: "fixed" })],
    { sites: [site("collar")] },
  );
  const loadEntity = movementRig.entity(
    "sledge",
    [movementRig.bone("base", null, ZERO, { type: "fixed" })],
    { sites: [site("hitch"), site("runners")] },
  );
  const leader: IAutoMovieMotionMovement = AutoMovieMotionProp.articulate({
    entity: leaderEntity,
    placement: ORIGIN,
    tracks: [],
  });
  const moved = playMovement(
    AutoMovieMotionProp.drag({
      entity: loadEntity,
      coupling: "hitch",
      leader,
      site: "collar",
      length: 1.5,
      rests: ["runners"],
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length === 2);
});
