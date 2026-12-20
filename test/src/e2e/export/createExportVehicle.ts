import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieCompilerFinding,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelPoseSample,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { exportSedan } from "../../fixtures/e2e-template-sdk/internal/exportSedan";

/** Roll a compiled sedan a quarter turn, carrying both tyres and hubs. */
export async function createExportVehicle(
  format: "gltf" | "glb",
): Promise<IVehicleDelivery> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const built: ReturnType<typeof compiler.model.compile> = compiler.model.compile(exportSedan());
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const scene: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, null> =
    compiler.model.product(built.value, { type: "scene" });
  const gear: IAutoMovieResult<IAutoMovieModelProducts["runningGear"], IAutoMovieCompilerFinding, null> =
    compiler.model.product(built.value, { type: "runningGear" });
  const reader: ReturnType<typeof compiler.model.prepare> = compiler.model.prepare(
    built.value, { tables: ["pose"], sites: [] },
  );
  compiler.close();
  if (!scene.success) assert.fail(JSON.stringify(scene.errors));
  if (!gear.success) assert.fail(JSON.stringify(gear.errors));
  if (!reader.success) assert.fail(JSON.stringify(reader.errors));
  const car: IAutoMovieModel = scene.value;
  const chassis: IAutoMovieModelProducts["runningGear"] = gear.value;
  assert.equal(chassis.type, "ackermann");
  const radius: number = chassis.wheels[0]!.radius;
  const indices: number[] = [];
  for (const { spin } of chassis.wheels)
    for (const id of built.value.model.affordances.find((site) => site.id === spin)!.parts!) {
      const index: number = car.parts.findIndex(
        (part: IAutoMovieModelPart): boolean => part.id === id,
      );
      assert.ok(index >= 0);
      indices.push(index);
    }
  assert.equal(new Set(indices).size, 8);
  const clip: IAutoMovieExportSource.IClip = {
    id: "roll", duration: 1,
    channels: [
      { source: ["model", car.id], path: "translation", interpolation: "LINEAR", times: [0, 1] },
      ...indices.map((index: number): IAutoMovieExportSource.IChannel => ({
        source: ["model", car.id, "part", car.parts[index]!.id],
        path: "rotation", interpolation: "LINEAR", times: [0, 1],
      })),
    ],
    sample(t: number): number[][] {
      const angle: number = 90 * t;
      const pose: IAutoMovieResult<IAutoMovieModelPoseSample, IAutoMovieCompilerFinding, null> =
        reader.value.read({
          type: "pose",
          state: {
            frontLeftSpin: [angle], frontRightSpin: [angle],
            rearLeftSpin: [angle], rearRightSpin: [angle],
          },
        });
      assert.ok(pose.success);
      return [[0, 0, radius * Math.PI / 2 * t], ...indices.map((
        index: number,
      ): number[] => {
        const { x, y, z, w } = pose.value.parts[index]!.transform!.rotation;
        return [x, y, z, w];
      })];
    },
  };
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
    {
      request: {
        type: "model",
        model: car.id,
        revision: "roll",
        evaluation: { type: "clips", clips: [{ id: "roll", start: 0, end: 1 }] },
        target: {
          format,
          recipient: "Blender 5.2.6 and Godot 4.8",
          extensions: [],
          influences: 4,
        },
        required: ["geometry", "material", "animation"],
        allow: [
          { feature: "geometry", loss: "approximated", source: null },
          { feature: "animation", loss: "approximated", source: null },
        ],
        budgets: [
          {
            feature: "geometry",
            metric: "position-m",
            maximum: 1e-6,
            coverage: "sampled",
          },
          {
            feature: "animation",
            metric: "position-m",
            maximum: 1e-6,
            coverage: "sampled",
          },
          {
            feature: "animation",
            metric: "angle-rad",
            maximum: 1 / 8388608,
            coverage: "sampled",
          },
        ],
        limits: { captureBytes: 4096, outputBytes: 1024 * 1024, samples: 4 },
      },
      source: {
        acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "roll",
          basis: "right-handed-y-up",
          metersPerUnit: 1,
          captureBytes: 0,
          models: [car],
          clips: [clip],
          production: null,
          resources: [],
          outcomes: [],
          scenes: [],
          release(): void {},
        }),
      },
    },
  );
  assert.ok(admitted.success, JSON.stringify(admitted));
  const prepared: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(prepared.success, JSON.stringify(prepared));
  const written: ReturnType<typeof prepared.value.write> = prepared.value.write();
  assert.ok(written.success && !written.value.cleanupError);
  return { files: written.value.files, chassis, parts: car.parts.length };
}

interface IVehicleDelivery {
  files: readonly IAutoMovieExportFile[];
  chassis: IAutoMovieVehicleAckermann;
  parts: number;
}
