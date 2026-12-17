import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** Roll a compiled sedan a quarter turn, carrying both tyres and hubs. */
export async function createExportVehicle(
  format: "gltf" | "glb",
): Promise<IVehicleDelivery> {
  const view: AutoMovieArchetypeCar.IView =
    AutoMovieArchetypeCar.prepare().edit(
      { kind: "sedan", model: "corolla" },
      42,
    );
  const built: ReturnType<typeof view.read<"model">> = view.read({
    type: "model",
  });
  assert.ok(built.success);
  const car: AutoMovieArchetypeCar.IOutputs["model"] = built.value;
  const chassis: ReturnType<typeof AutoMovieArchetypeCar.vehicle> = AutoMovieArchetypeCar.vehicle(
    car,
  );
  const radius: number = chassis.wheels[0]!.radius;
  const indices: number[] = [];
  for (const { spin } of chassis.wheels)
    for (const id of car.affordance(spin).parts!) {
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
      const pose: ReturnType<typeof car.articulate> = car.articulate({
        frontLeftSpin: angle, frontRightSpin: angle, rearLeftSpin: angle, rearRightSpin: angle,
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
  chassis: ReturnType<typeof AutoMovieArchetypeCar.vehicle>;
  parts: number;
}
