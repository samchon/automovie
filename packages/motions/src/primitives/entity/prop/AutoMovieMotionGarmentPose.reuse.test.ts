import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieGarmentLevel,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { heldPose, humanPerformer } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionGarmentPose } from "./AutoMovieMotionGarmentPose";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/entity/prop/AutoMovieMotionGarmentPose.reuse.test.ts",
  line: 15, column: 48,
};
const [WIDTH, HEIGHT, SIDES]: [number, number, number] = [0.3, 0.2, 12];

/** A closed upright post for the garment to be fitted on. */
function post(): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0.7, 1.2])
    for (let i: number = 0; i < SIDES; ++i) {
      const angle: number = 2 * Math.PI * i / SIDES;
      positions.push(0.06 * Math.cos(angle), y, -0.06 * Math.sin(angle));
    }
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  for (let i: number = 0; i < SIDES; ++i) {
    const next: number = (i + 1) % SIDES;
    indices.push(i, next, next + SIDES, i, next + SIDES, i + SIDES);
    indices.push(2 * SIDES, next, i, 2 * SIDES + 1, i + SIDES, next + SIDES);
  }
  return { positions, indices };
}

/** A tube sewn from two panels. Its wearer's hips are far enough beside it for no body part to touch it. */
const dressing: IAutoMovieDressing = {
  type: "dressing", id: "look", location,
  wearer: { type: "surface", ...post(), joints: {
    hips: { x: 2, y: 1, z: 0 }, leftUpperLeg: { x: 2.1, y: 0.95, z: 0 }, rightUpperLeg: { x: 1.9, y: 0.95, z: 0 },
  } },
  layers: [{
    id: "tube", location, at: { x: 0, y: 1.25, z: 0 }, clearance: 0.002, stretch: 0.05,
    fabric: { id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
      indexed: { stretchCompliance: 1 / 600 } },
    garment: {
      type: "garment", id: "tube", location, name: "tube", density: 0.2, spacing: 0.06,
      pieces: (["front", "back"] as const).map((id) => ({
        id, grain: { x: 0, y: 1 },
        placement: { translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 }, turn: { y: id === "front" ? 0 : 180 } },
        runs: [
          { id: "waist", from: { x: WIDTH / 2, y: 0 }, allowance: 0, opening: "waist" },
          { id: "left", from: { x: -WIDTH / 2, y: 0 }, allowance: 0 },
          { id: "hem", from: { x: -WIDTH / 2, y: -HEIGHT }, allowance: 0, opening: "hem" },
          { id: "right", from: { x: WIDTH / 2, y: -HEIGHT }, allowance: 0 },
        ],
      })),
      seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
        id: a!, a: [{ panel: "front", edge: a!, from: 0, to: 1 }], b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
      })),
      holds: [{ opening: "waist", level: -0.25 }],
    },
  }],
};

/** A person who stands in the tube, whose waist goes with the hips. */
function film(id: string, seconds: number): IAutoMovieMotionPerformance {
  return {
    type: "performance", id, location,
    performers: [humanPerformer(location, "wearer", [heldPose("stand", seconds)])],
    props: [{
      id: "tube", location, frame: movementRig.ORIGIN, points: {},
      soft: AutoMovieMotionGarmentPose.follow({ wearer: "wearer", cloth: {
        // Less than a row of the cloth, so the waist alone is held.
        type: "layer", dressing, layer: "tube", band: { joint: "hips", depth: 0.02 }, colliders: [], selfCollision: true,
        solver: { fixedStepDuration: 0.05, gravity: { x: 0, y: -9.80665, z: 0 }, drag: 0, iterations: 1,
          referenceSpeed: 1, maxSteps: 8 },
      } }),
    }],
  };
}

function levels(compiler: AutoMovieCompiler, spacings: readonly number[]): readonly IAutoMovieGarmentLevel[] {
  const result = compiler.motion.physics.prepareGarmentLevels({ performance: "fitting", wearer: "wearer", spacings });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function hang(level: IAutoMovieGarmentLevel, filmSecond: number): readonly number[] {
  const result = level.performance().soft("tube", { filmSecond });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

/** What each level is certified to show. */
const certificates = (rows: readonly IAutoMovieGarmentLevel[]) =>
  rows.map(({ id, drift, certificates: own }) => ({ id, drift, own }));

test("a session keeps the certificate of each garment level and solves no level twice", () => {
  const work: IAutoMovieCompilerExecution[] = [];
  const compiler = new AutoMovieCompiler({ observe: (event) => work.push(event) });
  onTestFinished(() => compiler.close());
  /** Solves run, certificates measured, and solves asked for, since the last call. */
  function spent(): { solved: number; certified: number; asked: number } {
    const count = (name: string, ...types: IAutoMovieCompilerExecution["type"][]): number =>
      work.filter((event) => event.name === name && types.includes(event.type)).length;
    const total = {
      solved: count("physics.soft", "service"), certified: count("motion.garmentCertificate", "execute"),
      asked: count("motion.soft", "execute", "reuse"),
    };
    work.length = 0;
    return total;
  }
  const added = compiler.replace([film("fitting", 0.25), film("other", 0.25)]);
  if (!added.success) assert.fail(JSON.stringify(added.errors));

  // One full solve and one per level, though each certificate reads the full one.
  const first = levels(compiler, [0.1, 0.15]);
  const { solved, certified } = spent();
  assert.deepEqual({ solved, certified }, { solved: 3, certified: 2 });
  assert.deepEqual(first.map(({ id }) => id), ["full", "0.1", "0.15"]);
  assert.ok(first.slice(1).every(({ drift }) => drift > 0));

  // The certificates come back without a look at the solves behind them, so losing those costs nothing.
  const again = levels(compiler, [0.1, 0.15]);
  const repeated = spent();
  assert.deepEqual([repeated.solved, repeated.certified], [0, 0]);
  assert.ok(repeated.asked <= 1, `${repeated.asked}`);
  assert.deepEqual(certificates(again), certificates(first));

  // Drawing one level reads its own solve and leaves the other one alone.
  const drawn = hang(again[1]!, 0.25);
  assert.deepEqual(spent(), { solved: 0, certified: 0, asked: 1 });

  const unrelated = compiler.update(film("other", 0.35));
  if (!unrelated.success) assert.fail(JSON.stringify(unrelated.errors));
  const kept = levels(compiler, [0.1, 0.15]);
  const elsewhere = spent();
  assert.deepEqual([elsewhere.solved, elsewhere.certified], [0, 0]);
  assert.deepEqual(certificates(kept), certificates(first));

  // One more level pays for itself only.
  levels(compiler, [0.1, 0.12, 0.15]);
  const further = spent();
  assert.deepEqual([further.solved, further.certified], [1, 1]);

  const fresh = new AutoMovieCompiler({ capacity: 0 });
  onTestFinished(() => fresh.close());
  const bare = fresh.replace([film("fitting", 0.25)]);
  if (!bare.success) assert.fail(JSON.stringify(bare.errors));
  const uncached = levels(fresh, [0.1, 0.15]);
  assert.deepEqual(certificates(uncached), certificates(first));
  assert.deepEqual(hang(uncached[1]!, 0.25), drawn);

  // Another motion of the wearer is another solve of every level.
  const moved = compiler.update(film("fitting", 0.35));
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  levels(compiler, [0.1, 0.15]);
  const changed = spent();
  assert.deepEqual([changed.solved, changed.certified], [3, 2]);
});
