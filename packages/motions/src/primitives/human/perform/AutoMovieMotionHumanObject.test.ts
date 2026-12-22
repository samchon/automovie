import {
  AutoMovieArchetypeCloth,
  AutoMovieArchetypeHammer,
  AutoMovieArchetypeHandcuffs,
  AutoMovieArchetypeScissors,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieSoftSolver,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { placedRig } from "../../../internal/test/motions/placedRig";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "./AutoMovieMotionHumanObject";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts",
  line: 39,
  column: 41,
};

// Preserve the film gates for rigid contacts, sites and position refinement in metres.
const RIGID: number = 0.002;
const SITE: number = 0.005;
const REFINEMENT: number = 0.001;

function grid(value: number): number {
  return Math.round(value / REFINEMENT) * REFINEMENT + 0;
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function session(): AutoMovieCompiler {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  return compiler;
}

function standing(
  compiler: AutoMovieCompiler,
  props: readonly IAutoMovieMotionPerformance.IProp[],
  frames: readonly IAutoMoviePerformanceReader.IFrameRequest[],
): IAutoMoviePerformanceReader {
  const stand = movementModel(movementRig.on("support", {}));
  if (frames.length === 0) {
    const submitted = compiler.replace([stand.declaration]);
    if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  }
  const result = compiler.motion.author.prepare({
    type: "performance",
    id: "stage",
    location,
    props,
    performers: frames.length === 0 ? [placedRig(location, "a", stand, 1)] : [{
      id: "a",
      location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "person", location }),
        frame: movementRig.ORIGIN,
      },
      actions: AutoMovieMotionHumanChain.subject("a").play({
        id: "stand",
        location,
        name: "stand",
        law: {
          type: "human",
          timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
          base: { type: "entered", props: {} },
          parts: [],
          policy: {},
        },
      }).actions,
    }],
  }, { frames });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("the chain stays on the cuffs and within its rest length at both resolutions", () => {
  const compiler: AutoMovieCompiler = session();
  const model = AutoMovieArchetypeHandcuffs.create({
    location: { file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts", line: 88, column: 17 },
    id: "handcuffs",
    model: "700C",
    perimeter: 0.18,
    strand: 0.0035,
    boxHeight: 0.012,
    boxWidth: 0.028,
    boxLength: 0.0145,
    link: 0.003,
    chain: 0.048,
  });
  const lines = compiler.model.product(model, { type: "lines" });
  if (!lines.success) assert.fail(JSON.stringify(lines.errors));
  const length = lines.value.find(({ id }) => id === "chain")?.length;
  assert.ok(length !== undefined && length !== null);
  const reader = compiler.model.prepare(model, { tables: ["span"], sites: [] });
  if (!reader.success) assert.fail(JSON.stringify(reader.errors));
  const span = reader.value.read({ type: "span", state: {}, line: "chain" });
  if (!span.success) assert.fail(JSON.stringify(span.errors));
  const owner = AutoMovieMotionHumanObject.prop({
    id: "cuffs", location, subject: model, fixed: true,
    frame: { position: { x: 0, y: 1.2, z: 0.5 }, rotation: movementRig.ORIGIN.rotation },
  });
  const ends = [span.value.span.from, span.value.span.to].map(({ x, y, z }) =>
    ({ x, y: y + 1.2, z: z + 0.5 }),
  );
  for (const links of [8, 24]) {
    const film = standing(compiler, [owner, AutoMovieMotionHumanObject.cord("chain", {
      id: "chain", location, owner, links, mass: CHAIN_MASS, solver: SOLVER, friction: 0,
    })], []);
    for (const filmSecond of [0, 0.5, 1]) {
      const sample = film.soft("chain", { filmSecond });
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      const packed = sample.value;
      assert.equal(packed.length, 3 * (links + 1));
      const points = Array.from({ length: links + 1 }, (_, i) => ({
        x: packed[3 * i]!, y: packed[3 * i + 1]!, z: packed[3 * i + 2]!,
      }));
      assert.ok(distance(points[0]!, ends[0]!) <= RIGID);
      assert.ok(distance(points[links]!, ends[1]!) <= RIGID);
      for (const point of points)
        for (const end of ends) assert.ok(distance(point, end) <= length + RIGID);
    }
  }
});

test("the thumb ring moves around the pivot while the finger ring remains fixed", () => {
  const compiler: AutoMovieCompiler = session();
  const scissors = AutoMovieArchetypeScissors.create({
    id: "scissors",
    location: { file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts", line: 135, column: 15 },
  });
  const reader = compiler.model.prepare(scissors, {
    tables: ["site"], sites: ["pivot", "thumbRing", "fingerRing"],
  });
  if (!reader.success) assert.fail(JSON.stringify(reader.errors));
  const placement: IAutoMovieTransform = {
    translation: movementRig.ORIGIN.position,
    rotation: movementRig.ORIGIN.rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
  const site = (id: string, pivot: number): IAutoMovieVector3 => {
    const result = reader.value.read({ type: "site", id, state: { pivot: [pivot] }, placement });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value.frame.translation;
  };
  const pivot = site("pivot", 0);
  const closed = site("thumbRing", 0);
  const opened = site("thumbRing", 20);
  assert.ok(distance(closed, opened) > SITE);
  assert.ok(Math.abs(distance(opened, pivot) - distance(closed, pivot)) <= RIGID);
  assert.ok(Math.abs(opened.y - closed.y) <= RIGID);
  assert.ok(distance(site("fingerRing", 0), site("fingerRing", 20)) <= RIGID);
  assert.equal(reader.value.read({ type: "site", id: "none", state: { pivot: [20] }, placement }).success, false);
  const hammer = AutoMovieArchetypeHammer.create({
    location: { file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts", line: 163, column: 18 },
    id: "hammer",
    length: 0.3302,
    gripDiameter: 0.035,
    mass: 0.675,
    headMass: 0.448,
  }, 1);
  const rigid = compiler.model.prepare(hammer, { tables: [], sites: [] });
  if (!rigid.success) assert.fail(JSON.stringify(rigid.errors));
  assert.equal(rigid.value.joints.length, 0);
});

/** The chain's mass, kilograms, a staged test input. */
const CHAIN_MASS: number = 0.05;

/** The cord's solver, a staged test input: a 600 Hz step under standard gravity (CFL <= 1 at 24 links). */
const SOLVER: IAutoMovieSoftSolver = {
  fixedStepDuration: 1 / 600,
  gravity: { x: 0, y: -9.80665, z: 0 },
  drag: 0,
  iterations: 20,
  stiffness: { structural: 1, shear: 1, bend: 0 },
  referenceSpeed: 1,
  maxSteps: 100000,
};

/**
 * firstBlock names the nearest obstacle a body of the stated breadth and
 * height cannot pass along a straight stretch, and none it passes.
 */
test("object firstBlock names the nearest obstacle a body of its size cannot pass, and none it passes beside or beneath", (): void => {
  const compiler: AutoMovieCompiler = session();
  const box = (subject: string, x: readonly [number, number], z: readonly [number, number], bottom: number, top: number): IAutoMovieCompilerEnvironment.IObstacle => ({
    subject,
    footprint: [
      { x: x[0], y: 0, z: z[0] },
      { x: x[1], y: 0, z: z[0] },
      { x: x[1], y: 0, z: z[1] },
      { x: x[0], y: 0, z: z[1] },
    ],
    bottom,
    top,
  });
  const stretch = (obstacles: readonly IAutoMovieCompilerEnvironment.IObstacle[], breadth: number, height: number, to: number) => {
    const result = compiler.environment.firstBlock({
      obstacles, need: { breadth, height },
      from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: to },
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const block = result.value;
    return block === null ? null : { subject: block.subject, at: grid(block.at.z), distance: grid(block.distance) };
  };
  const wall = box("wall", [-1, 1], [2, 3], 0, 2.4);
  const farther = box("farther", [-1, 1], [4, 5], 0, 2.4);
  const beam = box("beam", [-1, 1], [2, 2.2], 2, 2.2);
  const post = box("post", [0.2, 0.4], [2, 2.2], 0, 2.4);
  assert.deepEqual(
    {
      wall: stretch([farther, wall], 0.5, 1.7, 5),
      short: stretch([wall], 0.5, 1.7, 1),
      beneath: stretch([beam], 0.5, 1.7, 5),
      tall: stretch([beam], 0.5, 2.1, 5),
      beside: stretch([post], 0.3, 1.7, 5),
      broad: stretch([post], 0.5, 1.7, 5),
    },
    {
      wall: { subject: "wall", at: grid(2), distance: grid(2) },
      short: null,
      beneath: null,
      tall: { subject: "beam", at: grid(2), distance: grid(2) },
      beside: null,
      broad: { subject: "post", at: grid(2), distance: grid(2) },
    },
  );
});

test("grip sockets turn with their own hands and worn objects follow their named bones", () => {
  const grip = AutoMovieMotionHumanObject.prepareGrip({ side: "left" }, "a");
  const worn = AutoMovieMotionHumanObject.prepareGrip({ side: "right", bone: "head" });
  assert.ok(grip.type === "site" && worn.type === "link");
  assert.deepEqual(grip, { type: "site", entity: "a", site: "gripLeft" });
  assert.deepEqual(worn, { type: "link", link: "head" });
  const film = standing(session(), [], [
    { type: "site", performer: "a", path: ["gripRight"] },
    { type: "site", performer: "a", path: [grip.site] },
    { type: "joint", performer: "a", path: ["rightHand"] },
    { type: "joint", performer: "a", path: ["leftHand"] },
    { type: "joint", performer: "a", path: [worn.link] },
    { type: "joint", performer: "a", path: ["head"] },
  ]);
  const sample = film.read({ filmSecond: 0.5 });
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  const [right, left, rightHand, leftHand, head] = sample.value.performers[0]!.frames;
  assert.ok(right && left && rightHand && leftHand && head);
  const gripLocal = AutoMovieGeometryRotationOperations.aimPlane(
    { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }, 0,
  );
  assert.ok(AutoMovieGeometryQuaternion.angle(
    right.world.rotation,
    AutoMovieGeometryQuaternion.multiply(rightHand.world.rotation, gripLocal),
  ) <= 1e-12);
  assert.ok(AutoMovieGeometryQuaternion.angle(
    left.world.rotation,
    AutoMovieGeometryQuaternion.multiply(leftHand.world.rotation, gripLocal),
  ) <= 1e-12);
  for (const [socket, near, far] of [[right, rightHand, leftHand], [left, leftHand, rightHand]] as const) {
    const offset = distance(socket.world.translation, near.world.translation);
    assert.ok(offset > REFINEMENT);
    assert.ok(offset < distance(socket.world.translation, far.world.translation));
  }
  assert.deepEqual(head.world, sample.value.performers[0]!.frames[5]!.world);
});

test("a staged towel supplies the material for the authored particle grid", () => {
  const subject = AutoMovieArchetypeCloth.create({ location: { file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts", line: 255, column: 19 }, id: "cloth", model: "towel", width: 0.7, length: 1.35, thickness: 0.0045, arealMass: 0.55 });
  const towel = AutoMovieMotionHumanObject.textile({
    id: "towel", location, subject,
    frame: { position: { x: 0, y: 1.17, z: 0.3 }, rotation: movementRig.ORIGIN.rotation },
  }, { columns: 3, rows: 5, friction: 0.4, solver: SOLVER });
  const film = standing(session(), [towel], []);
  const grid = film.soft("towel", { filmSecond: 0 });
  if (!grid.success) assert.fail(JSON.stringify(grid.errors));
  assert.equal(grid.value.length, 3 * 5 * 3);
  assert.ok(grid.value.every(Number.isFinite));
});
