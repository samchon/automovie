import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieIndexedSoftCloth,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";
import { AutoMovieRenderGarment } from "@automovie/render";
import assert from "node:assert/strict";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";

/**
 * Stage a one-triangle cape on a standing man as followed cloth, record the
 * performance's own solve, check that the draw page draws that record, and
 * bind the same recorded surface for export.
 *
 * @todo Waits for a garment history of a loose sheet of a staged motion, which
 *   `AutoMovieExport.garmentSource` and `AutoMovieRenderGarment` read. Then the
 *   cape is a loose sheet that a staging fixes to the neck of a standing person,
 *   and the performance and its solver go.
 * @returns The displayed neck and the recorded cape at {@link SECOND}, which
 *   the recipient's vertices must match, and a writer per format.
 */
export function createExportFollowedGarment(
  compiler: AutoMovieCompiler,
  recipient: string,
) {
  const subject: string = "ann";
  const human = sdkBody(subject);
  const { location } = human;
  const cloth: IAutoMovieIndexedSoftCloth = cape(subject);
  const steps: number = SECOND / cloth.solver.fixedStepDuration;
  assert.ok(
    Math.abs(steps - Math.round(steps)) <= 1e-9,
    `${steps} solver steps`,
  );
  const performance = compiler.motion.author.prepare({
    type: "performance", id: "export-followed-garment", location,
    performers: [{
      id: subject, location, seed: "export-followed-garment",
      source: {
        type: "spawn", subject: human,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: AutoMovieMotionHumanChain.subject(subject).play({
        id: "stand", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 1 }),
      }).actions,
    }],
    props: [{
      id: "cape", location,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {},
      soft: { type: "clothFollow", cloth, wearer: subject },
    }],
  }, { frames: [{ type: "joint", performer: subject, path: ["neck"] }] });
  if (!performance.success) assert.fail(JSON.stringify(performance.errors));
  assert.ok(performance.value.interval.end > SECOND);
  const recorded = performance.value.garment({
    subject: "cape",
    item: "cape",
    cut: "cape-1",
    material: "wool",
  });
  if (!recorded.success) assert.fail(JSON.stringify(recorded.errors));
  const history: IAutoMovieGarmentHistory = recorded.value;
  const frame = history.sample(SECOND);
  assert.ok(frame !== null);
  assert.equal(frame.support, subject);
  const sample = performance.value.read({ filmSecond: SECOND });
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  const neck = sample.value.performers[0]!.frames[0];
  assert.ok(neck?.type === "joint" && neck.path[0] === "neck");
  const { x, y, z } = neck.world.translation;
  const layer: IAutoMovieGarmentLayer = {
    history,
    finish: {
      id: "wool",
      baseColor: { r: 0.2, g: 0.3, b: 0.4, a: 1, hex: null },
      metallic: 0,
      roughness: 0.8,
    },
  };
  // The draw page reads the same recorded history, with no second solve.
  const drawn = AutoMovieRenderGarment.prepare([layer])(SECOND)[0];
  assert.ok(drawn !== undefined);
  assert.deepEqual(
    Array.from(drawn.surface.mesh.positions),
    Array.from(frame.surface.mesh.positions),
  );
  assert.deepEqual(Array.from(drawn.surface.mesh.indices ?? []), [0, 1, 2]);
  return {
    neck: [x, y, z],
    vertices: Array.from(frame.surface.mesh.positions),
    deliver: (
      format: "glb" | "gltf",
    ): Promise<readonly IAutoMovieExportFile[]> =>
      deliver(layer, format, recipient),
  };
}

/**
 * The film second the delivery samples, inside the one-second stand. A record
 * interpolates the solve's fixed steps, and a step pins the anchor at the
 * displayed bone, so the anchored vertex equals the neck only at a whole
 * number of steps: here 60 steps of 1/120 s.
 */
const SECOND: number = 0.5;

/** A cape of one triangle hung from the wearer's neck at its first particle. */
function cape(actor: string): IAutoMovieIndexedSoftCloth {
  return {
    version: 1,
    id: "cape",
    units: "meter",
    type: "indexed-cloth",
    rest: [0, 1.5, 0, 0.3, 1.5, 0, 0, 1.2, 0],
    mass: [0.01, 0.01, 0.01],
    indices: [0, 1, 2],
    solver: {
      fixedStepDuration: 1 / 120,
      gravity: { x: 0, y: -9.81, z: 0 },
      drag: 0,
      iterations: 4,
      referenceSpeed: 1,
      maxSteps: 1200,
      stretchCompliance: 0,
    },
    anchors: [
      {
        id: "neck",
        particle: 0,
        position: null,
        binding: {
          kind: "actor-bone",
          actor,
          bone: "neck",
          offset: { x: 0, y: 0, z: 0 },
        },
      },
    ],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

async function deliver(
  layer: IAutoMovieGarmentLayer,
  format: "glb" | "gltf",
  recipient: string,
): Promise<readonly IAutoMovieExportFile[]> {
  const request = { model: "cape", revision: "followed-midpoint" };
  return (await deliverExport({
    request: {
      type: "model",
      ...request,
      evaluation: { type: "rest" },
      target: { format, recipient, extensions: [], influences: 4 },
      limits: {
        captureBytes: Number.MAX_SAFE_INTEGER,
        outputBytes: Number.MAX_SAFE_INTEGER,
        samples: Number.MAX_SAFE_INTEGER,
      },
      required: ["geometry"],
      budgets: [
        {
          feature: "geometry",
          metric: "position-m",
          maximum: 1e-6,
          coverage: "sampled",
        },
      ],
      allow: [
        { feature: "geometry", loss: "approximated", source: null },
        { feature: "animation", loss: "unsupported", source: null },
        { feature: "physics", loss: "unsupported", source: null },
      ],
    },
    source: AutoMovieExport.garmentSource(request, [layer], SECOND),
  })).files;
}
