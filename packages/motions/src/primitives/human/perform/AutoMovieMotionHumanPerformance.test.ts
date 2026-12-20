import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { AutoMovieArchetypeWall } from "@automovie/archetypes";

import type {
  IAutoMovieAffordance,
  IAutoMovieMotionKinematicWindow,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { placedRig } from "../../../internal/test/motions/placedRig";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanThrowing,
} from "../../../index";

const ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: ROTATION,
};

let body: IAutoMovieMotionHumanBody;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function actor(
  subject: string = "a",
  at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
  yaw: number = 0,
): IAutoMovieMotionHumanPerformance.IInput["performers"][number] {
  return {
    subject,
    body,
    at,
    yaw,
    proficiency: { type: "level", level: "trained" },
  };
}

function stand(hold: number = 1): IAutoMovieMotionHumanPerformance.IInput["composition"] {
  return AutoMovieMotionHumanChain.subject("a").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold, sway: 0 },
  }).node;
}

function heldBall(
  subject: string,
  side: "left" | "right",
): IAutoMovieMotionHumanProp {
  const grip: IAutoMovieAffordance = {
    id: "grip",
    kind: "handle",
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: ROTATION,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    grip: "power",
    aperture: 0.17,
  };
  return {
    subject,
    frame: ORIGIN,
    points: {},
    held: { subject: "a", side, site: "grip" },
    affordances: [grip],
    shapes: [{
      id: "ball",
      kind: "sphere",
      material: "rubber",
      transform: ORIGIN,
      radius: 0.085,
    }],
  };
}

function affordance(id: string, point: IAutoMovieVector3): IAutoMovieAffordance {
  return {
    id,
    kind: "handle",
    frame: {
      translation: point,
      rotation: ROTATION,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}

function indexedCloth(): IAutoMovieMotionHumanProp.IIndexedSoftCloth {
  return {
    version: 1,
    id: "cloth",
    units: "meter",
    type: "indexed-cloth",
    rest: [0, 1, 0, 0.2, 1, 0, 0.2, 0.8, 0, 0, 0.8, 0],
    mass: [0.05, 0.05, 0.05, 0.05],
    indices: [0, 1, 2, 0, 2, 3],
    solver: {
      fixedStepDuration: 1 / 60,
      gravity: { x: 0, y: -9.80665, z: 0 },
      drag: 0,
      iterations: 4,
      referenceSpeed: 1,
      maxSteps: 60,
      stretchCompliance: 1e-5,
    },
    anchors: [{
      id: "hand",
      particle: 0,
      position: null,
      binding: {
        kind: "actor-bone",
        actor: "a",
        bone: "rightHand",
        offset: { x: 0, y: 0, z: 0 },
      },
    }],
    rims: { hem: 0 },
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

describe("AutoMovieMotionHumanPerformance", (): void => {
  test("reads a performer's pose, bones, posture, segments and overlays from the placed film", (): void => {
    const performance: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "placed-film",
        performers: [actor()],
        composition: stand(1),
      });
    assert.deepEqual(performance.errors, []);
    assert.equal(performance.end, 1);

    const posed = performance.pose("a");
    assert.equal(performance.pose("a"), posed);
    const pose = posed(0.5);
    assert.equal(pose.skeleton, body.skeleton.id);
    assert.ok(pose.root !== null);
    assert.deepEqual(posed(0.5), pose);

    const boned = performance.bones("a");
    assert.equal(performance.bones("a"), boned);
    const bones = boned(0.5);
    assert.ok(bones.length > 0);
    assert.ok(bones[AutoMovieGeometryBoneIndex.leftFoot] !== undefined);
    assert.ok(Number.isFinite(bones[AutoMovieGeometryBoneIndex.leftFoot]!.worldPosition.y));

    const posture = performance.posture("a")(0.5);
    assert.ok(Number.isFinite(posture.root.x));
    assert.ok(Number.isFinite(posture.yaw));
    assert.ok(Object.keys(posture.joints).length > 0);
    assert.deepEqual(performance.posture("a")(0.5), posture);

    const segments = performance.segments("a");
    assert.equal(segments.length, 1);
    assert.equal(segments[0]!.name, "stand");
    assert.deepEqual(performance.segments("a"), segments);
    assert.deepEqual(performance.overlays("a"), []);
  });

  test("returns a placed prop's rest frame, attachments, articulated state and named sites", (): void => {
    const marker: IAutoMovieMotionHumanProp = {
      subject: "marker",
      frame: {
        position: { x: 1, y: 0, z: 0 },
        rotation: ROTATION,
      },
      points: {
        tip: {
          point: { x: 0, y: 1, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
        },
      },
    };
    const dial: IAutoMovieMotionHumanProp = {
      subject: "dial",
      frame: ORIGIN,
      points: {},
      tracks: [{
        articulation: "turn",
        start: 0,
        duration: 1,
        travel: (t: number): number => 45 * t,
      }],
    };
    const rod: IAutoMovieMotionHumanProp = {
      subject: "rod",
      frame: ORIGIN,
      points: {},
      affordances: [affordance("tip", { x: 0, y: 1, z: 0 })],
      tethers: [{
        id: "line",
        from: "tip",
        to: { prop: "bob", point: "hook" },
        length: { kind: "free", metres: 3 },
      }],
    };
    const bob: IAutoMovieMotionHumanProp = {
      subject: "bob",
      frame: {
        position: { x: 2, y: 0, z: 0 },
        rotation: ROTATION,
      },
      points: {},
      affordances: [affordance("hook", { x: 0, y: 1, z: 0 })],
    };
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "prop-readers",
      performers: [actor()],
      props: [heldBall("ball", "right"), marker, dial, rod, bob],
      composition: stand(1),
    });
    assert.deepEqual(performance.errors, []);

    assert.deepEqual(performance.prop("marker")(0.5), marker.frame);
    const attached = performance.propAttachments("ball");
    assert.ok(attached.length > 0, "a held ball has a bone attachment");
    assert.ok(attached.every((span) => span.end >= span.start));
    assert.ok(attached.some((span) => span.subject === "a" && span.bone === "rightHand"));
    const flightlessProp: IAutoMovieRigidTransform = performance.prop("ball")(0.5);
    assert.ok(Number.isFinite(flightlessProp.position.y));

    const state = performance.state("dial");
    assert.deepEqual(state(0), { turn: 0 });
    assert.equal(state(0.5).turn, 22.5);
    assert.equal(state(2).turn, 45);

    const site = performance.site("marker", "tip");
    const placed = site(0.25);
    assert.ok(placed.success && placed.value !== null);
    assert.deepEqual(placed.value.position, { x: 1, y: 1, z: 0 });
    const missingPoint = performance.site("marker", "absent")(0.25);
    assert.ok(!missingPoint.success);
    assert.equal(missingPoint.value, null);
    assert.equal(missingPoint.errors[0]?.axis, "point");

    const tether = performance.tether("rod", "line");
    assert.ok(tether.success && tether.value !== null);
    const span = tether.value(0.5);
    assert.equal(span.length, 3);
    assert.equal(span.taut, false);
    assert.ok(span.points.length > 2);
    assert.ok(Math.abs(span.from.x - 0) < 1e-9 && Math.abs(span.from.y - 1) < 1e-9);
    assert.ok(Math.abs(span.to.x - 2) < 1e-9 && Math.abs(span.to.y - 1) < 1e-9);
    assert.ok(span.points.slice(1, -1).some((point) => point.y < 1));
    const absentTether = performance.tether("rod", "absent");
    assert.ok(!absentTether.success);
    assert.equal(absentTether.value, null);
  });

  test("reads a launched prop's flight, ball play, hit record and fracture plan", (): void => {
    const wallModel = requireArchetypeFixture(
      AutoMovieArchetypeWall.create({
        kind: "full",
        height: 2.5,
        length: 2.4384,
        thickness: 0.2,
        breach: { centre: 0, bottom: 0.8, width: 0.9, height: 0.85 },
        fractureEnergy: 2000,
      }),
    );
    const wall = AutoMovieMotionHumanObject.prop(
      "wall",
      wallModel,
      { at: { x: 0, y: 0, z: 1.5 }, yaw: 0 },
    );
    const ball: IAutoMovieMotionHumanProp = {
      ...heldBall("ball", "right"),
      body: { mass: 0.29, centerOfMass: null, restitution: 0.6 },
    };
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "thrown-ball",
      performers: [actor()],
      props: [ball, wall],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "pass",
        template: AutoMovieMotionHumanThrowing.pass,
        params: {
          side: "right",
          ball: "ball",
          release: {
            position: { x: -0.15, y: body.measure.chestHeight + 0.05, z: 0.45 },
            rotation: ROTATION,
          },
          velocity: { x: 0, y: 0, z: 8 },
          deliver: 0.2,
          recover: 0.2,
          follow: 0.2,
        },
      }).node,
    });
    assert.deepEqual(performance.errors, []);

    const flights = performance.flights("ball");
    assert.equal(flights.length, 1);
    const flight = flights[0]!;
    assert.equal(flight.prop, "ball");
    assert.equal(flight.published.velocity.z, 8);
    assert.ok(flight.launch > 0 && flight.launch < performance.end);
    assert.equal(flight.contact?.struck.kind, "prop");
    if (flight.contact?.struck.kind === "prop")
      assert.equal(flight.contact.struck.subject, "wall");
    const midFlight = flight.launch + Math.min(0.05, (flight.end - flight.launch) / 2);
    const shown = performance.prop("ball")(midFlight);
    assert.ok(Number.isFinite(shown.position.z));
    assert.deepEqual(shown.position, flight.frame(midFlight).position);

    const play = performance.play("ball");
    assert.equal(play.ball, "ball");
    assert.ok(play.events.some((event) => event.kind === "launch"));
    assert.ok(play.events.some((event) => event.kind === "contact" && event.struck.kind === "prop"));
    assert.deepEqual(performance.play("unused"), { ball: "unused", events: [] });

    const hits = performance.hits("wall");
    assert.ok(hits.length > 0);
    const hit = hits.find((event) => event.kind === "hit")!;
    assert.ok(hit);
    assert.equal(hit.target, "wall");
    assert.equal(hit.object, "ball");
    assert.deepEqual(performance.hits("wall"), performance.hits().filter((event) => event.target === "wall"));

    const fractured = performance.fracture({
      subject: "wall",
      hit: hit.id,
      model: wallModel,
      budget: { energy: 2000, momentum: { x: 0, y: 0, z: 2 } },
    });
    assert.ok(fractured.success, fractured.success ? undefined : JSON.stringify(fractured.errors));
    assert.ok(fractured.value !== null);
    assert.equal(fractured.value.contact.time, hit.time);
    assert.equal(fractured.value.at(hit.time - 0.01), null);
    const pieces = fractured.value.at(hit.time);
    assert.ok(pieces !== null && pieces.length > 0);
    assert.ok(pieces!.every((piece) => piece.model !== undefined));
    const intact = performance.fracture({
      subject: "wall",
      hit: hit.id,
      model: wallModel,
      budget: { energy: 1, momentum: { x: 0, y: 0, z: 0 } },
    });
    assert.ok(intact.success);
    assert.equal(intact.value, null);
    const absent = performance.fracture({
      subject: "wall",
      hit: "missing-hit",
      model: wallModel,
      budget: { energy: 2000, momentum: { x: 0, y: 0, z: 2 } },
    });
    assert.ok(absent.success);
    assert.equal(absent.value, null);
  });

  test("returns the rhythm bearing of held custody and prepares target aims", (): void => {
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "bearing-and-aim",
      performers: [actor()],
      props: [heldBall("leftBall", "left"), heldBall("rightBall", "right")],
      composition: stand(1),
    });
    assert.deepEqual(performance.errors, []);
    const bearing = performance.prepareRhythmBearing("a");
    const held = bearing(0.5);
    assert.deepEqual(performance.prepareRhythmBearing("a")(0.5), held);
    assert.equal(held.leftArm, true);
    assert.equal(held.rightArm, true);
    assert.equal(held.trunk, false);

    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const own: IAutoMovieMotionHumanPerformanceAim.IOwn = {
      heights: { low: 0.5, middle: body.measure.chestHeight, high: 1.6 },
      range: 1,
      body,
      subject: "a",
      prepareBones: (_requested) => (posture) =>
        body.poseResolution.resolveMap(display(posture)),
    };
    const posture: IAutoMovieMotionHumanPosture = performance.posture("a")(0.5);
    const point = performance.prepareAim({
      kind: "point",
      at: { x: 0, y: 1.25, z: 1.5 },
      frame: "world",
      normal: { x: 0, y: 0, z: -2 },
    }, own);
    const world = point(0.5, posture);
    assert.ok(world.success && world.value !== null);
    assert.deepEqual(world.value.point, { x: 0, y: 1.25, z: 1.5 });
    assert.ok(Math.abs(world.value.normal.z + 1) < 1e-12);
    const self = performance.prepareAim({ kind: "self", region: "sternum" }, own);
    const sternum = self(0.5, posture);
    assert.ok(sternum.success && sternum.value !== null);
    assert.ok(Number.isFinite(sternum.value.point.y));
    const denied = performance.prepareAim({
      kind: "self",
      region: "missing-region" as never,
    }, own)(0.5, posture);
    assert.ok(!denied.success);
    assert.equal(denied.value, null);
  });

  test("solves soft particle positions, named rims and gripping hand loads", (): void => {
    const cloth: IAutoMovieMotionHumanProp = {
      subject: "cloth",
      frame: ORIGIN,
      points: {},
      soft: indexedCloth(),
    };
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "soft-cloth",
      performers: [actor()],
      props: [cloth],
      composition: stand(0.25),
    });
    assert.deepEqual(performance.errors, []);

    const soft = performance.soft("cloth");
    assert.ok(soft.success && soft.value !== null);
    const read = soft.value;
    const first = read(0);
    const later = read(0.1);
    assert.equal(first.length, 12);
    assert.equal(later.length, 12);
    assert.ok(first.every((value) => Number.isFinite(value)));
    assert.notDeepEqual(later, first);

    const rim = performance.softRim("cloth", "hem");
    assert.ok(rim.success && rim.value !== null);
    const points = rim.value(0.1);
    assert.equal(points.length, 4);
    for (const [index, point] of points.entries()) {
      const particle = index;
      assert.ok(Math.abs(point.x - later[particle * 3]!) < 1e-9);
      assert.ok(Math.abs(point.y - later[particle * 3 + 1]!) < 1e-9);
      assert.ok(Math.abs(point.z - later[particle * 3 + 2]!) < 1e-9);
    }
    const absentRim = performance.softRim("cloth", "cuff");
    assert.ok(!absentRim.success);
    assert.equal(absentRim.value, null);
    assert.equal(absentRim.errors[0]?.axis, "rim");

    const load = performance.softLoad("cloth", "a", "right");
    assert.ok(load.success && load.value !== null);
    const force = load.value(0.1);
    assert.ok(Number.isFinite(force.x) && Number.isFinite(force.y) && Number.isFinite(force.z));
    assert.ok(Math.abs(force.y) > 0, `the hand bears the hanging cloth, got ${JSON.stringify(force)}`);
    const left = performance.softLoad("cloth", "a", "left");
    assert.ok(left.success && left.value !== null);
    assert.deepEqual(left.value(0.1), { x: 0, y: 0, z: 0 });
  });

  test("retains only completed kinematic windows on the prepared performance", (): void => {
    const compiler = motionSession();
    const model = movementModel(movementRig.door());
    const submitted = compiler.replace([model.declaration]);
    if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
    const source: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "kinematic-window",
      location: { file: "AutoMovieMotionHumanPerformance.test.ts", line: 485, column: 49 },
      performers: [placedRig(
        { file: "AutoMovieMotionHumanPerformance.test.ts", line: 487, column: 20 },
        "door", model, 0.5,
      )],
    };
    const original = compiler.motion.prepare(source);
    if (!original.success) assert.fail(JSON.stringify(original.errors));
    const window: IAutoMovieMotionKinematicWindow = { kind: "kinematic", start: 0, end: 1 / 30 };
    const baked = compiler.motion.prepare({ ...source, simulations: [window] });
    if (!baked.success) assert.fail(JSON.stringify(baked.errors));
    assert.deepEqual(baked.value.simulations, [{ window, duration: window.end - window.start }]);
    const repeated = compiler.motion.prepare({ ...source, simulations: [window] });
    if (!repeated.success) assert.fail(JSON.stringify(repeated.errors));
    assert.deepEqual(repeated.value.simulations, baked.value.simulations);
    const refused = compiler.motion.prepare({
      ...source, simulations: [{ ...window, end: original.value.interval.end + 1 }],
    });
    assert.ok(!refused.success);
    assert.ok(refused.errors.some((error) => error.path.includes("window") || error.segments.includes("simulations")));
    assert.deepEqual(refused.value?.simulations ?? [], []);
    assert.deepEqual(original.value.simulations, []);
  });
});
