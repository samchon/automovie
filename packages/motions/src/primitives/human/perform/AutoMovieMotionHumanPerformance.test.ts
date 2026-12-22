import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanThrowing,
} from "../../../index";
import {
  heldPose,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts",
  line: 25,
  column: 3,
};

const ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;
const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: ROTATION };

function ballModel(id: string): IAutoMovieModelDeclaration {
  return {
    type: "model",
    id,
    location,
    name: id,
    draw: { family: "ball", units: {} },
    parts: [{ id: "body", color: "#d06030", shape: { type: "sphere", radius: 0.085 } }],
    sites: [{
      id: "grip",
      kind: "handle",
      at: { part: "body", axes: "model" },
      aperture: 0.17,
    }],
    physics: { mass: 0.29, material: "rubber" },
  };
}

function heldBall(id: string, side: "left" | "right"): IAutoMovieMotionPerformance.IProp {
  return {
    id,
    location,
    subject: ballModel(`${id}-model`),
    frame: ORIGIN,
    points: {},
    held: { subject: "a", side, site: "grip" },
  };
}

function indexedCloth(): IAutoMovieMotionIndexedCloth {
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

describe("compiler performance reader", (): void => {
  test("reads a performer's root, motion pose, bones, clinical state and actions deterministically", (): void => {
    const compiler = motionSession();
    const prepared = compiler.motion.author.prepare(
      {
        type: "performance",
        id: "placed-film",
        location,
        performers: [humanPerformer(location, "a", [heldPose("stand", 1)])],
      },
      { keypoints: ["a"] },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader = prepared.value;
    assert.deepEqual(reader.interval, { start: 0, end: 1 });
    assert.equal(reader.actions.length, 1);
    assert.equal(reader.actions[0]!.action, "stand");
    assert.equal(reader.actions[0]!.overlay, null);

    const first = readPerformance(reader, 0.5).performers[0]!;
    const second = readPerformance(reader, 0.5).performers[0]!;
    assert.ok(first.motion !== null);
    assert.ok(first.bones !== null && first.bones.length > 0);
    assert.ok(Number.isFinite(first.bones[AutoMovieGeometryBoneIndex.leftFoot]!.worldPosition.y));
    assert.ok(Number.isFinite(first.root.position.x));
    assert.deepEqual(second.motion, first.motion);
    assert.deepEqual(second.root, first.root);
  });

  test("publishes a held prop's custody interval and world frame", (): void => {
    const compiler = motionSession();
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "prop-custody",
      location,
      performers: [humanPerformer(location, "a", [heldPose("stand", 1)])],
      props: [heldBall("ball", "right")],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader = prepared.value;
    const attached = reader.custody.filter((span) => span.prop === "ball");
    assert.ok(attached.length > 0);
    assert.ok(attached.some((span) => span.carrier === "a" && span.bone === "rightHand"));
    const prop = reader.prop("ball", { filmSecond: 0.5 });
    if (!prop.success) assert.fail(JSON.stringify(prop.errors));
    assert.ok(Number.isFinite(prop.value.position.y));
  });

  test("reads a launched prop's flight, wall hit interaction and fracture pieces", (): void => {
    const compiler = motionSession();
    const wallModel = AutoMovieArchetypeWall.create({
      location,
      kind: "full",
      height: 2.5,
      length: 2.4384,
      thickness: 0.2,
      mass: 1250,
      breach: { centre: 0, bottom: 0.8, width: 0.9, height: 0.85 },
      fractureEnergy: 2000,
    });
    const wall = AutoMovieMotionHumanObject.prop({
      id: "wall",
      location,
      subject: wallModel,
      frame: { position: { x: 0, y: 0, z: 1.5 }, rotation: ROTATION },
      fixed: true,
    });
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "thrown-ball",
      location,
      performers: [
        humanPerformer(location, "a", [
          AutoMovieMotionHumanThrowing.pass({
            side: "right",
            ball: "ball",
            release: {
              position: { x: -0.22, y: 1.35, z: 0.38 },
              rotation: AutoMovieGeometryTransform.facing(
                { x: 0, y: 0, z: 0 },
                { x: 0, y: 0, z: 1 },
                { x: 0, y: 1, z: 0 },
              ).rotation,
            },
            velocity: { x: 0, y: 0, z: 8 },
            deliver: 0.2,
            recover: 0.2,
            follow: 0.2,
          }),
        ]),
      ],
      props: [heldBall("ball", "right"), wall],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader = prepared.value;

    const release = reader.interactions.find((event) => event.kind === "release" && event.object === "ball");
    const hit = reader.interactions.find((event) => event.kind === "hit" && event.target === "wall");
    assert.ok(release !== undefined, JSON.stringify(reader.interactions));
    assert.ok(hit !== undefined, JSON.stringify(reader.interactions));
    assert.equal(hit.object, "ball");

    const beforeHit = reader.fracture(
      { subject: "wall", hit: hit.id, budget: { energy: 2000, momentum: { x: 0, y: 0, z: 2 } } },
      { filmSecond: Math.max(0, hit.filmSecond - 0.01) },
    );
    if (!beforeHit.success) assert.fail(JSON.stringify(beforeHit.errors));
    assert.equal(beforeHit.value, null);

    const atHit = reader.fracture(
      { subject: "wall", hit: hit.id, budget: { energy: 2000, momentum: { x: 0, y: 0, z: 2 } } },
      { filmSecond: hit.filmSecond },
    );
    if (!atHit.success) assert.fail(JSON.stringify(atHit.errors));
    assert.ok(atHit.value !== null && atHit.value.length > 0);

    const intact = reader.fracture(
      { subject: "wall", hit: hit.id, budget: { energy: 1, momentum: { x: 0, y: 0, z: 0 } } },
      { filmSecond: hit.filmSecond },
    );
    if (!intact.success) assert.fail(JSON.stringify(intact.errors));
    assert.equal(intact.value, null);
  });

  test("returns rhythm bearing for held custody and resolves world and self target aims", (): void => {
    const compiler = motionSession();
    const prepared = compiler.motion.author.prepare(
      {
        type: "performance",
        id: "bearing-and-aim",
        location,
        performers: [humanPerformer(location, "a", [heldPose("stand", 1)])],
        props: [heldBall("leftBall", "left"), heldBall("rightBall", "right")],
      },
      { frames: [{ type: "site", performer: "a", path: ["sternum"] }] },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader = prepared.value;
    const instant = { filmSecond: 0.5 };

    const bearing = reader.bearing("a", instant);
    if (!bearing.success) assert.fail(JSON.stringify(bearing.errors));
    assert.equal(bearing.value.leftArm, true);
    assert.equal(bearing.value.rightArm, true);
    assert.equal(bearing.value.trunk, false);

    const worldAim = reader.aim(
      "a",
      { kind: "point", at: { x: 0, y: 1.25, z: 1.5 }, frame: "world", normal: { x: 0, y: 0, z: -2 } },
      instant,
    );
    if (!worldAim.success) assert.fail(JSON.stringify(worldAim.errors));
    assert.deepEqual(worldAim.value.point, { x: 0, y: 1.25, z: 1.5 });
    assert.ok(Math.abs(worldAim.value.normal.z + 1) < 1e-12);

    const selfAim = reader.aim("a", { kind: "self", region: "sternum" }, instant);
    if (!selfAim.success) assert.fail(JSON.stringify(selfAim.errors));
    assert.ok(Number.isFinite(selfAim.value.point.y));
  });

  test("solves soft particle positions, named rims and gripping hand loads", (): void => {
    const compiler = motionSession();
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "soft-cloth",
      location,
      performers: [humanPerformer(location, "a", [heldPose("stand", 0.25)])],
      props: [{ id: "cloth", location, frame: ORIGIN, points: {}, soft: indexedCloth() }],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader = prepared.value;

    const first = reader.soft("cloth", { filmSecond: 0 });
    const later = reader.soft("cloth", { filmSecond: 0.1 });
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!later.success) assert.fail(JSON.stringify(later.errors));
    assert.equal(first.value.length, 12);
    assert.equal(later.value.length, 12);
    assert.notDeepEqual(later.value, first.value);

    const rim = reader.softRim("cloth", "hem", { filmSecond: 0.1 });
    if (!rim.success) assert.fail(JSON.stringify(rim.errors));
    assert.equal(rim.value.length, 4);
    for (const [index, point] of rim.value.entries()) {
      assert.ok(Math.abs(point.x - later.value[index * 3]!) < 1e-9);
      assert.ok(Math.abs(point.y - later.value[index * 3 + 1]!) < 1e-9);
      assert.ok(Math.abs(point.z - later.value[index * 3 + 2]!) < 1e-9);
    }
    assert.equal(reader.softRim("cloth", "cuff", { filmSecond: 0.1 }).success, false);

    const rightLoad = reader.softLoad("cloth", "a", "right", { filmSecond: 0.1 });
    const leftLoad = reader.softLoad("cloth", "a", "left", { filmSecond: 0.1 });
    if (!rightLoad.success) assert.fail(JSON.stringify(rightLoad.errors));
    if (!leftLoad.success) assert.fail(JSON.stringify(leftLoad.errors));
    assert.ok(Math.abs(rightLoad.value.y) > 0);
    assert.deepEqual(leftLoad.value, { x: 0, y: 0, z: 0 });
  });
});
