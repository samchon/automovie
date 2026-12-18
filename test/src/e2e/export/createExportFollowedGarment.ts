import { AutoMovieExport } from "@automovie/exchange";
import { AutoMovieHumanCanonicalBody as Body } from "@automovie/human";
import type {
  IAutoMovieExportFile,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieMotionGarmentPose as Garment,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { AutoMovieRenderGarment } from "@automovie/render";
import assert from "node:assert/strict";

import { M_AVERAGE } from "../../internal/people/M_AVERAGE";

/**
 * The film second the delivery samples, inside the one-second stand. A record
 * interpolates the solve's fixed steps, and a step pins the anchor at the
 * displayed bone, so the anchored vertex equals the neck only at a whole
 * number of steps: here 60 steps of 1/120 s.
 */
const SECOND: number = 0.5;

/**
 * Stage a one-triangle cape on a standing man as followed cloth, record the
 * performance's own solve, check that the draw page draws that record, and
 * bind it for export: the first user of `AutoMovieMotionGarmentPose.follow`
 * and `record` across the file boundary.
 *
 * @returns The displayed neck and the recorded cape at {@link SECOND}, which
 *   the recipient's vertices must match, and a writer per format.
 */
export function createExportFollowedGarment() {
  const subject: string = "ann";
  const canonical: IAutoMovieHumanCanonicalBody.IBody = Body.prepare(M_AVERAGE.params, {
    id: subject,
    mass: M_AVERAGE.mass,
  });
  const movement: IAutoMovieMotionMovementClothFollow = Garment.follow({
    cloth: cape(subject),
    wearer: subject,
  });
  // The quotient carries the rounding of 1/120, not a fraction of a step.
  const steps: number = SECOND / movement.cloth.solver.fixedStepDuration;
  assert.ok(Math.abs(steps - Math.round(steps)) <= 1e-9, `${steps} solver steps`);
  const performance = AutoMovieMotionHumanPerformance.prepare({
    seed: "export-followed-garment",
    performers: [{
      subject,
      body: AutoMovieMotionHumanBody.create(canonical.skeleton, canonical.profile, canonical.anthropometry),
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [{
      subject: "cape",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {},
      movement,
    }],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 1 },
    }).node,
  });
  if (!performance.success) assert.fail(JSON.stringify(performance.errors));
  assert.ok(performance.value.end > SECOND);
  const recorded = Garment.record(performance.value, {
    subject: "cape", item: "cape", cut: "cape-1", material: "wool", movement,
  });
  if (!recorded.success) assert.fail(JSON.stringify(recorded.errors));
  const history: IAutoMovieGarmentHistory = recorded.value;
  const frame = history.sample(SECOND);
  assert.ok(frame !== null);
  assert.equal(frame.support, subject);
  const neck: IAutoMovieResolvedBone | undefined = performance.value
    .bones(subject)(SECOND)
    .find((bone) => bone?.bone === "neck");
  assert.ok(neck !== undefined);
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
  assert.deepEqual(Array.from(drawn.surface.mesh.positions), Array.from(frame.surface.mesh.positions));
  assert.deepEqual(Array.from(drawn.surface.mesh.indices ?? []), [0, 1, 2]);
  return {
    neck: [neck.worldPosition.x, neck.worldPosition.y, neck.worldPosition.z],
    vertices: Array.from(frame.surface.mesh.positions),
    deliver: (format: "glb" | "gltf"): Promise<readonly IAutoMovieExportFile[]> =>
      deliver(layer, format),
  };
}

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
    anchors: [{
      id: "neck",
      particle: 0,
      position: null,
      binding: { kind: "actor-bone", actor, bone: "neck", offset: { x: 0, y: 0, z: 0 } },
    }],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

async function deliver(
  layer: IAutoMovieGarmentLayer,
  format: "glb" | "gltf",
): Promise<readonly IAutoMovieExportFile[]> {
  const request = { model: "cape", revision: "followed-midpoint" };
  const admitted = AutoMovieExport.admit({
    request: {
      type: "model",
      ...request,
      evaluation: { type: "rest" },
      target: { format, recipient: "Three r187", extensions: [], influences: 4 },
      limits: { captureBytes: 4096, outputBytes: 65536, samples: 8 },
      required: ["geometry"],
      budgets: [{ feature: "geometry", metric: "position-m", maximum: 1e-6, coverage: "sampled" }],
      allow: [
        { feature: "geometry", loss: "approximated", source: null },
        { feature: "animation", loss: "unsupported", source: null },
        { feature: "physics", loss: "unsupported", source: null },
      ],
    },
    source: AutoMovieExport.garmentSource(request, [layer], SECOND),
  });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const plan = await admitted.value.prepare();
  if (!plan.success) assert.fail(JSON.stringify(plan.errors));
  const result = plan.value.write();
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.ok(!result.value.cleanupError);
  return result.value.files;
}
