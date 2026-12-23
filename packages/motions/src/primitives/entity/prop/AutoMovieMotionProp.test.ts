import { AutoMovieArchetypeFlower, AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { nclose, qclose, vclose } from "@automovie/config";

import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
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

import { here } from "../../../internal/test/here";
import { AutoMovieMotionProp } from "./AutoMovieMotionProp";
import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import {
  type IMovementModel,
  movementDimensions,
  movementModel,
  playPlacedMovement,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionRail } from "../vehicle/AutoMovieMotionRail";

/**
 * The stock daisy's stem, driven by a wind on its own hinge: the stem's base
 * holds where it stands and the stem leans downwind.
 */
test("a wind leans the stock flower's stem downwind about its held base", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeFlower.create({
    location: here(),
    mass: 0.00213,
  }, 1));
  const height: number | undefined = movementDimensions(model).height;
  assert.ok(height !== undefined);
  const placement: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const wind: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  const plan: ReturnType<typeof playMovementRig> = playMovementRig(
    AutoMovieMotionProp.vegetationPose({
      model: model.reference,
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
    model,
  );
  const rest: IAutoMovieRigidTransform = playMovementRig(
    { type: "entity", model: model.reference, course: { type: "placement", placement } },
    model,
  ).frame("link", "stem", 0)!;
  for (const time of [2, 4, 6]) {
    const stem: IAutoMovieRigidTransform = plan.frame("link", "stem", time)!;
    assert.ok(
      Math.hypot(stem.position.x - rest.position.x, stem.position.y - rest.position.y, stem.position.z - rest.position.z) <= 1e-9,
      `the stem's base moves at ${time} s`,
    );
    // The local +X stem axis gains a positive world +Z component.
    assert.ok(
      stem.rotation.x * stem.rotation.z - stem.rotation.w * stem.rotation.y >
        rest.rotation.x * rest.rotation.z - rest.rotation.w * rest.rotation.y,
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
const BALL: IMovementModel = movementModel(
  AutoMovieArchetypeSphericalBall.create({
    location: here(),
    kind: "football",
    id: "ball",
    grip: "power",
  }, 1),
);
const location = here();

/** A joint track raises the authored hinge and holds its end value after the span. */
test("articulate moves each named link along its track and holds the end", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("arm", [
    movementRig.bone("base", null, ZERO, { type: "fixed" }),
    movementRig.bone("shoulder", "base", ZERO, movementRig.revolute({ x: 1, y: 0, z: 0 }, -90, 90)),
  ]));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProp.articulate({
      model: model.reference,
      placement: ORIGIN,
      tracks: [
        {
          link: "shoulder",
          profile: { type: "minimum-jerk", from: 0, to: 45, start: 0, end: 2 },
        },
        {
          link: "shoulder",
          profile: { type: "minimum-jerk", from: 45, to: -10, start: 4, end: 5 },
        },
      ],
    }),
    model,
  );
  assert.ok(Math.abs(plan.pose(1).travels.shoulder! - 22.5) <= 1e-6, `${plan.pose(1).travels.shoulder}`);
  assert.ok(Math.abs(plan.pose(3).travels.shoulder! - 45) <= 1e-6, `${plan.pose(3).travels.shoulder}`);
  // A second track of the same link goes on from where the first one ended.
  assert.ok(Math.abs(plan.pose(6).travels.shoulder! + 10) <= 1e-6, `${plan.pose(6).travels.shoulder}`);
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

/** A lane 2 m wide from z = -4 to 0 with a ball rolled along it at 2 m/s and one pin. */
function deckMovement(
  { ball: from = -2.4, pin: { x, z } = { x: 0, z: -1.6 } }: { ball?: number; pin?: { x: number; z: number } } = {},
): IAutoMovieMotionMovementRigid {
  const shape = { material: "solid", transform: ORIGIN };
  const half = { x: 1, y: 0.05, z: 2 };
  const surface = solid("lane", { x: 0, y: -half.y, z: -2 }, { ...shape, id: "bed", kind: "box", halfExtents: half }, moments(half));
  const radius = 0.1;
  const moment = 0.4 * radius * radius;
  const ballRigid: IAutoMovieMotionHumanPrecisionDeck.IBall = {
    ...solid("ball", { x: 0, y: radius, z: from }, { ...shape, id: "ball", kind: "sphere", radius }, { x: moment, y: moment, z: moment }),
    velocity: { x: 0, y: 0, z: 2 },
  };
  // As narrow and as tall as a tenpin on its base, 2.03 in by 15 in.
  const pinHalf = { x: 0.026, y: 0.19, z: 0.026 };
  const points: IAutoMovieVector3[] = [];
  for (const right of [-pinHalf.x, pinHalf.x])
    for (const up of [-pinHalf.y, pinHalf.y])
      for (const ahead of [-pinHalf.z, pinHalf.z]) points.push({ x: right, y: up, z: ahead });
  const pin = solid("pin", { x, y: pinHalf.y, z }, { ...shape, id: "pin", kind: "hull", points }, moments(pinHalf));
  return AutoMovieMotionProp.bake({
    release: 0,
    end: 1,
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
  // The ball starts without spin. Friction of 0.2 brings it to rolling at 5/7 of
  // its speed, and it meets the pin 0.674 m on.
  const braking: number = 0.2 * 9.80665;
  const slipping: number = 2 * 2 / (7 * braking);
  const slipped: number = 2 * slipping - braking * slipping ** 2 / 2;
  const met: number = slipping + (0.674 - slipped) / (2 * 5 / 7);
  const hit = ballBody.instants.find(({ name }) => name === "impact:pin");
  assert.ok(hit && Math.abs(hit.time - met) <= 0.02, `${met}, not ${JSON.stringify(ballBody.instants)}`);
  const pin = moved.value.bodies[2]!;
  assert.ok(AutoMovieGeometryVector3.distance(pin.pose(0).root.position, pin.pose(0.3).root.position) <= 0.002, "the pin moves before it is met");
  assert.ok(pin.pose(1).root.position.z > pin.pose(0).root.position.z + 0.05, "the pin is not driven on");
});

/** A toppling watch adds the named standing body over the deck without moving it. */
test("toppled reports the named standing pins from the deck", (): void => {
  const deck = deckMovement();
  const watched = AutoMovieMotionProp.toppled({ deck, pins: ["pin"] });
  assert.deepEqual(watched.bodies, deck.bodies);
  const falls = (delivery: IAutoMovieMotionMovementRigid): string[] => {
    const moved = playMovement(delivery);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return moved.value.bodies.flatMap(({ instants }) => instants.map(({ name }) => name)).filter((name) => name.startsWith("topple"));
  };
  assert.deepEqual(falls(watched), ["topple:pin"]);
  // A pin beside the ball's way is left standing, and nobody asks about it unwatched.
  assert.deepEqual(falls(AutoMovieMotionProp.toppled({ deck: deckMovement({ pin: { x: 0.6, z: -1.6 } }), pins: ["pin"] })), []);
  assert.deepEqual(falls(deck), []);
});

/** A pocketed watch credits the named balls at the authored pocket mouths. */
test("pocketed watches the credited balls at the deck pockets", (): void => {
  // The ball runs over the lane's end at z = 0 and is below the bed 0.4 m on.
  const deck = deckMovement({ ball: -0.4, pin: { x: 0.8, z: -3 } });
  const watched = AutoMovieMotionProp.pocketed({
    deck,
    balls: ["ball"],
    pockets: [
      { id: "cup", point: { x: 0, y: 0, z: 0.4 }, reach: 0.2 },
      { id: "corner", point: { x: 0.8, y: 0, z: 0.4 }, reach: 0.2 },
    ],
  });
  assert.deepEqual(watched.bodies, deck.bodies);
  const moved = playMovement(watched);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.deepEqual(moved.value.bodies[1]!.instants.map(({ name }) => name).filter((name) => name.startsWith("cross")), ["cross:ball:cup"]);
});

/** A goal watch adds the crossing of the thrown ball through the fixed mouth. */
test("goals watches the thrown ball through a fixed goal", (): void => {
  const thrown = (x: number): IAutoMovieMotionMovementRigid => ({
    type: "rigid",
    bodies: [{
      model: BALL.reference,
      shape: { type: "round", radius: 0.12, gyration: 2 / 3 },
      from: { position: { x, y: 0.2, z: 0 }, rotation: IDENTITY },
      velocity: { x: 0, y: 0, z: 4 },
      start: 0,
    }],
    planes: [{ point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.1 }],
    end: 2,
  });
  const goal: IAutoMovieMotionPerformance.IProp = stageProp(
    "goal",
    [{ id: "mouth", kind: "aperture", frame: FRAME, extent: null, width: 2, height: 2 }],
    {},
  );
  const scored = (x: number): string[] => {
    const moved = playPlacedMovement(AutoMovieMotionProp.goals({ flight: thrown(x), ball: "ball", goal: goal.id }), {
      performance: {
        type: "performance",
        id: "goal-shot",
        location,
        performers: [],
        props: [{
          ...goal,
          fixed: true,
          frame: { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        }],
      },
    }, BALL);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return moved.value.bodies[0]!.instants.map(({ name }) => name).filter((name) => name.startsWith("cross"));
  };
  assert.deepEqual(scored(0), ["cross:ball:goal"]);
  assert.deepEqual(scored(3), [], "a ball two metres wide of the post scores");
});

/** A rolling ball stays above its support, moves forward and comes to rest. */
test("roll moves a round body forward over its support plane", (): void => {
  const roll = (spin?: IAutoMovieVector3) => {
    const moved = playMovement(
      AutoMovieMotionProp.roll({
        model: BALL.reference,
        motion: {
          from: { position: { x: 0, y: 0.12, z: -2 }, rotation: IDENTITY },
          radius: 0.12,
          gyration: 2 / 3,
          velocity: { x: 0, y: 0, z: 1.6 },
          ...(spin === undefined ? {} : { spin }),
          surface: { point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.2, resistance: 0.02 },
          start: 0,
          end: 30,
        },
      }),
      BALL,
    );
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return moved.value.bodies[0]!;
  };
  const body = roll();
  const z = (time: number): number => body.pose(time).root.position.z + 2;
  for (const time of [0, 1, 3, 20])
    assert.ok(Math.abs(body.pose(time).root.position.y - 0.12) <= 1e-3, `it leaves its support at ${time} s`);
  // Without slip it turns by the way it goes over its radius.
  const turned: number = AutoMovieGeometryQuaternion.angle(IDENTITY, body.pose(0.1).root.rotation);
  assert.ok(z(0.1) > 0.1 && Math.abs(turned - z(0.1) / 0.12) <= 0.01, `it turns ${turned} rad over ${z(0.1)} m`);
  // Rolling resistance of 0.02 stops it within v² / 2a of a sliding body and
  // of a ball that also has its spin to lose.
  const rest: number = body.instants.find(({ name }) => name === "rest")!.time;
  assert.ok(z(rest) > 6 && z(rest) < 11.5, `it comes to rest after ${z(rest)} m`);
  assert.ok(Math.abs(z(rest + 1) - z(rest)) <= 1e-6, "it does not stay at rest");
  // Let go without spin it slips first.
  const slipping = roll(ZERO);
  assert.ok(slipping.instants.find(({ name }) => name === "rolling")!.time > 0.05, "it rolls at once");
  assert.ok(slipping.pose(1).root.position.z < body.pose(1).root.position.z, "slipping costs it no speed");
});

/** A sliding prop keeps its upright attitude while friction brings it to rest. */
test("slide moves an upright prop along its plane and holds its attitude", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.slide({
      model: BALL.reference,
      motion: {
        from: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        velocity: { x: 0, y: 0, z: 1.2 },
        surface: { point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.2, resistance: 0.02 },
        start: 0,
        end: 2,
      },
    }),
    BALL,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  // Friction of 0.2 takes 1.2 m/s in 0.61 s and 0.367 m.
  const rest: number = body.instants.find(({ name }) => name === "rest")!.time;
  const slid: number = body.pose(rest).root.position.z;
  assert.ok(rest > 0.5 && rest <= 0.62 && slid > 0.32 && slid <= 0.37, `${slid} m in ${rest} s`);
  assert.ok(Math.abs(body.pose(2).root.position.z - slid) <= 1e-9, "it does not stay at rest");
  for (const time of [0, 0.3, 1])
    assert.ok(Math.abs(body.pose(time).root.rotation.w - 1) <= 1e-9, `it turns at ${time} s`);
});

/** A leaning disc spins down on its rim to lay flat at the end of the take. */
test("spinDown lays a leaning disc flat on its support", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.spinDown({
      model: BALL.reference,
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
    BALL,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length === 1);
  const body = moved.value.bodies[0]!;
  // The disc's axis is +Y, so it stands 18 degrees off level and ends level.
  const tilt = (time: number): number =>
    Math.acos(Math.min(1, AutoMovieGeometryQuaternion.rotateVector(body.pose(time).root.rotation, { x: 0, y: 1, z: 0 }).y)) * 180 / Math.PI;
  const flat: number = body.instants.find(({ name }) => name === "flat")!.time;
  assert.ok(Math.abs(tilt(0) - 18) <= 0.1 && tilt(flat) <= 0.5, `${tilt(0)}, then ${tilt(flat)} degrees`);
  assert.ok(tilt(flat / 2) < 18 && tilt(flat / 2) > 0.5, "it does not lean less and less");
});

/** A falling plate descends to the ground and lands at its authored height. */
test("flutter drops a thin plate through still air to its landing", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.flutter({
      model: BALL.reference,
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
    BALL,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  const landing: number = body.instants.find(({ name }) => name === "landing")!.time;
  // The air holds a card back against the 0.59 s of a free fall.
  assert.ok(landing - 0.25 > Math.sqrt(2 * 1.7 / 9.80665), `it falls 1.7 m in ${landing - 0.25} s`);
  assert.ok(Math.abs(body.pose(landing).root.position.y) <= 0.1, `it lands at ${body.pose(landing).root.position.y} m`);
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
  const calm = playMovement(AutoMovieMotionProp.flutter({ model: BALL.reference, motion: flutter }), BALL);
  const windy = playMovement(
    AutoMovieMotionProp.flutterInWind({
      model: BALL.reference,
      motion: flutter,
      wind: { mean: { x: 3, y: 0, z: 0 } },
    }),
    BALL,
  );
  assert.ok(calm.success && windy.success, JSON.stringify([calm, windy]));
  const drift: number = windy.value.bodies[0]!.pose(2).root.position.x - calm.value.bodies[0]!.pose(2).root.position.x;
  assert.ok(drift > 0, `downwind drift is ${drift} m`);
});

function fractureSource(): IAutoMovieMotionMovement {
  return AutoMovieMotionProp.slide({
    model: BALL.reference,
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
      time: 0.3,
      geometry: { corners: CORNERS, sites: SITES },
    }),
    BALL,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
  const whole = playMovementRig(fractureSource(), BALL).pose(0.3).root;
  for (const piece of pieces) {
    assert.deepEqual(piece.instants, [{ name: "fracture", time: 0.3 }]);
    for (const time of [0.3, 0.9])
      assert.ok(vclose(piece.pose(time).root.position, whole.position) && qclose(piece.pose(time).root.rotation, whole.rotation), `it moves by ${time} s`);
  }
});

/** Fracture falls drop each piece from rest onto the authored level floor. */
test("fractureFall drops every piece onto the level floor", (): void => {
  const moved = playMovement(
    AutoMovieMotionProp.fractureFall({
      source: fractureSource(),
      time: 0,
      geometry: { corners: CORNERS, sites: SITES },
      end: 3,
      floor: 0,
    }),
    BALL,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
  // They fall 2 m freely from rest and lie on the floor.
  for (const piece of pieces) {
    assert.ok(Math.abs(piece.pose(0.4).root.position.y - (2 - 9.80665 * 0.08)) <= 0.005, "it does not fall freely");
    assert.ok(Math.abs(piece.pose(3).root.position.y) <= 0.005, "it does not reach the floor");
  }
});

/** Fracture separation sends pieces off at their own authored horizontal rates. */
test("fractureSeparate sends every piece at its authored horizontal velocity", (): void => {
  const separate = (friction?: number) => {
    const moved = playMovement(
      AutoMovieMotionProp.fractureSeparate({
        source: fractureSource(),
        time: 0,
        geometry: { corners: CORNERS, sites: SITES },
        end: 3,
        floor: 0,
        ...(friction === undefined ? {} : { friction }),
        velocities: [{ x: -0.4, z: 0 }, { x: 0.4, z: 0.2 }],
      }),
      BALL,
    );
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return moved.value.bodies.filter((body) => body.piece !== undefined);
  };
  const pieces = separate();
  const at = (body: typeof pieces[number], time: number): IAutoMovieVector3 => body.pose(time).root.position;
  assert.ok(Math.abs(at(pieces[0]!, 0.4).x + 0.16) <= 1e-6 && Math.abs(at(pieces[0]!, 0.4).z) <= 1e-6);
  assert.ok(Math.abs(at(pieces[1]!, 0.4).x - 0.16) <= 1e-6 && Math.abs(at(pieces[1]!, 0.4).z - 0.08) <= 1e-6);
  // On a floor with friction a piece slides on after it lands.
  assert.ok(at(separate(0.1)[1]!, 3).x > at(pieces[1]!, 3).x + 0.01, "it does not slide on");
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
    BALL,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
  // Every piece stops when it has fallen its 2 m and stays there.
  const rests = moved.value.fracture!.layout(null).rests;
  assert.equal(rests.length, 2);
  for (const [i, rest] of rests.entries()) {
    assert.ok(rest !== null && Math.abs(rest - Math.sqrt(4 / 9.80665)) <= 0.01, `piece ${i} rests at ${rest} s`);
    assert.ok(AutoMovieGeometryVector3.distance(pieces[i]!.pose(rest).root.position, pieces[i]!.pose(1).root.position) <= 1e-6);
    assert.ok(Math.abs(pieces[i]!.pose(1).root.position.y) <= 0.005, `piece ${i} stops above the floor`);
  }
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
  const { rotation } = moved.value.bodies[0]!.pose(1).root;
  // Local +X of the branch leans toward world +X while still pointing up.
  assert.ok(1 - 2 * (rotation.y * rotation.y + rotation.z * rotation.z) > 1e-6);
  assert.ok(rotation.x * rotation.y + rotation.w * rotation.z > 0);
});

test("vegetation reports each invalid beam in declaration order", (): void => {
  const beam = {
    length: 1, radius: 0.01, tip: 0.005, stiffness: 1e7,
    density: 600, leaves: 0, damping: 0.2,
  };
  const direction: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const moved = playMovement({ type: "entity", travels: [{
    type: "sway", wind: { mean: ZERO }, branches: [
      { base: ZERO, direction, branch: { ...beam, length: -1 } },
      { base: ZERO, direction, branch: { ...beam, damping: 2 } },
    ],
  }] });
  assert.ok(!moved.success);
  assert.deepEqual(moved.errors.map((error) => error.value), [-1, 2]);
});

/** Several branches of one fixed plant bend together in a shared wind window. */
test("vegetationSiblingPose bends every branch on the fixed plant in one wind", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("shrub", [
    movementRig.bone("base", null, ZERO, { type: "fixed" }),
    movementRig.bone("a", "base", { x: 0, y: 0, z: 0 }, movementRig.revolute({ x: 0, y: 1, z: 0 }, -90, 90)),
    movementRig.bone("b", "base", { x: 0, y: 0, z: 0.1 }, movementRig.revolute({ x: 0, y: 1, z: 0 }, -90, 90)),
  ]));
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
      model: model.reference,
      placement: ORIGIN,
      branches: [
        { link: "a", branch },
        { link: "b", branch },
      ],
      wind: { mean: { x: 0, y: 0, z: 4 } },
      start: 0,
      end: 2,
    }),
    model,
  );
  for (const t of [0.5, 1, 2]) {
    assert.ok(plan.pose(t).travels.a !== undefined && plan.pose(t).travels.b !== undefined);
    // Branches along +X turn negatively about +Y to give way toward +Z.
    assert.ok(plan.pose(t).travels.a! < -1e-6);
    assert.ok(plan.pose(t).travels.b! < -1e-6);
  }
});

const WEARER: IAutoMovieMotionPlan.IProps = {
  performance: {
    type: "performance",
    id: "fitting",
    location,
    performers: [{
      id: "actor",
      location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "wearer", location }),
        frame: ORIGIN,
      },
      actions: [],
    }],
  },
};

/** Wearing a piece seats it on the named bone, and another bone seats it elsewhere. */
test("wear seats a piece on the named body segment", (): void => {
  const head = playPlacedMovement(AutoMovieMotionProp.wear({ wearer: "actor", bone: "head", height: 0.22 }), WEARER);
  const shin = playPlacedMovement(AutoMovieMotionProp.wear({ wearer: "actor", bone: "leftLowerLeg" }), WEARER);
  assert.ok(head.success && shin.success, JSON.stringify([head, shin]));
  assert.ok(head.value.seat !== undefined && shin.value.seat !== undefined);
  assert.notDeepEqual(head.value.seat, shin.value.seat);
  // The analytic fixture puts the knee at 0.50 m and the ankle at 0.09 m.
  const { x, y, z } = shin.value.seat.position;
  assert.ok(nclose(Math.hypot(x, y, z), 0.205));
});

/** A hip carrier hangs at the chosen hip and height, clear of the pelvis. */
test("hang places a carrier at the wearer's authored hip and height", (): void => {
  const hip = {
    side: "left" as const,
    height: 0.1,
    ahead: 20,
    room: 0.02,
    mouth: { x: 0, y: 0.12, z: 0 },
    rotation: IDENTITY,
  };
  const high = playPlacedMovement(AutoMovieMotionProp.hang("actor", { ...hip, height: 0.16 }), WEARER);
  const low = playPlacedMovement(AutoMovieMotionProp.hang("actor", hip), WEARER);
  assert.ok(high.success && low.success, JSON.stringify([high, low]));
  assert.ok(high.value.seat !== undefined && low.value.seat !== undefined);
  assert.notDeepEqual(high.value.seat, low.value.seat);
  assert.ok(nclose(high.value.seat.position.y, 0.04));
  assert.ok(nclose(low.value.seat.position.y, -0.02));
});

function stageProp(
  subject: string,
  affordances: NonNullable<IAutoMovieMotionHumanProp["affordances"]>,
  points: IAutoMovieMotionHumanProp["points"],
): IAutoMovieMotionPerformance.IProp {
  const model: IMovementModel = movementModel(movementRig.entity(
    subject,
    [movementRig.bone("base", null, ZERO, { type: "fixed" })],
    { sites: affordances.map((affordance) => ({ id: affordance.id, link: "base", affordance })) },
  ));
  return { id: subject, location, frame: ORIGIN, points, subject: model.declaration };
}

/** Seating a blade in its carrier stages the carried blade and the carrier pair. */
test("sheathe seats a blade in the carrier and reports the staged pair", (): void => {
  const carrier = stageProp(
    "scabbard",
    [{ id: "mouth", kind: "socket", frame: TRANSFORM, extent: null, depth: 0.1 }],
    { mouth: { point: ZERO, normal: { x: 0, y: 1, z: 0 } } },
  );
  const blade = stageProp(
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
  const moved = playPlacedMovement(
    AutoMovieMotionProp.sheathe(carrier.id, blade.id, { mouth: "mouth", tip: "tip", handle: "handle", clearance: 0.02 }),
    { performance: { type: "performance", id: "seat", location, performers: [], props: [carrier, blade] } },
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const { sheath: staging, seat } = moved.value;
  assert.ok(staging && seat);
  assert.equal(staging.sheath.carrier, "scabbard");
  assert.equal(staging.sheath.blade, "sword");
  assert.equal(staging.carrier.subject, "scabbard");
  assert.equal(staging.blade.subject, "sword");
  assert.equal(staging.blade.mounted?.prop, "scabbard");
  assert.equal(staging.blade.mounted?.point, staging.sheath.seat);
  assert.ok(vclose(seat.position, ZERO));
  assert.ok(qclose(seat.rotation, { x: 1, y: 0, z: 0, w: 0 }));
  assert.ok(nclose(staging.carrier.points[staging.sheath.entry]!.point.y, 0.82));
});

/** A line movement carries its rope radius, color and places between two targets. */
test("line declares a taut cord through the authored world targets", (): void => {
  const draw = (length?: number) => playMovement(
    AutoMovieMotionProp.line({
      id: "lead",
      radius: 0.012,
      through: [
        { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY } },
        { type: "world", transform: { position: { x: 1, y: 1, z: 0 }, rotation: IDENTITY } },
      ],
      ...(length === undefined ? {} : { length }),
      color: "#8a5a2b",
    }),
  );
  const cord = (length?: number) => {
    const moved = draw(length);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return moved.value.line!;
  };
  const taut = cord();
  assert.deepEqual([taut.id, taut.radius, taut.color], ["lead", 0.012, "#8a5a2b"]);
  const runs = (line: ReturnType<typeof cord>, expected: readonly IAutoMovieVector3[]): void => {
    const points = line.points(0)!;
    assert.ok(points.length === expected.length && points.every((point, i) => vclose(point, expected[i]!)), JSON.stringify(points));
  };
  const guides: readonly IAutoMovieVector3[] = [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }];
  // Without a length it ends at its last guide, and what is left of one hangs from there.
  runs(taut, guides);
  runs(cord(1.5), [...guides, { x: 1, y: 0.5, z: 0 }]);
  // A cord shorter than the way between its guides is refused.
  assert.equal(draw(0.8).success, false);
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
  const horse: IMovementModel = movementModel(leaderEntity);
  const load: IMovementModel = movementModel(loadEntity);
  const leader: IAutoMovieMotionMovement = AutoMovieMotionRail.tram({
    car: { model: horse.reference, length: 2 },
    path: { points: [ZERO, { x: 0, y: 0, z: 20 }], join: "straight" },
    run: { from: 2, to: 12, start: 0, rate: 2, acceleration: 2, jerk: 4 },
  });
  const moved = playMovement(
    AutoMovieMotionProp.drag({
      model: load.reference,
      ground: { type: "plane", height: 0 },
      coupling: "hitch",
      leader,
      site: "collar",
      length: 1.5,
      rests: ["runners"],
    }),
    horse,
    load,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length === 2);
  const [pulled, dragged] = moved.value.bodies;
  for (const time of [0, 1, 2, 4]) {
    const collar = pulled!.frame("site", "collar", time)!.position;
    const hitch = dragged!.frame("site", "hitch", time)!.position;
    assert.ok(Math.abs(AutoMovieGeometryVector3.distance(collar, hitch) - 1.5) <= 0.005, `the trace gives at ${time} s`);
    assert.ok(hitch.z < collar.z && Math.abs(hitch.y) <= 0.005, `the load does not trail on the ground at ${time} s`);
  }
  assert.ok(dragged!.pose(4).root.position.z > dragged!.pose(0).root.position.z + 3, "the load stays behind");
});
