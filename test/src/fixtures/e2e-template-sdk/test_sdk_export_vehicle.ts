import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** Check the installed construction and delivery packages against the same wheel centres. */
export async function test_sdk_export_vehicle(): Promise<void> {
  const reader: AutoMovieArchetypeCar.IReader = AutoMovieArchetypeCar.prepare();
  const view: AutoMovieArchetypeCar.IView = reader.edit(
    { kind: "sedan", model: "corolla" },
    42,
  );
  const built: ReturnType<typeof view.read<"model">> = view.read({
    type: "model",
  });
  assert.ok(built.success);
  const model: AutoMovieArchetypeCar.IOutputs["model"] = built.value;
  const chassis: ReturnType<typeof AutoMovieArchetypeCar.vehicle> = AutoMovieArchetypeCar.vehicle(
    model,
  );
  let releases: number = 0;
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
    {
      request: {
        type: "model",
        model: model.id,
        revision: "sedan",
        evaluation: { type: "rest" },
        target: {
          format: "gltf",
          recipient: "glTF 2.0",
          influences: 4,
          extensions: [],
        },
        required: ["geometry", "material"],
        allow: [{ feature: "geometry", loss: "approximated", source: null }],
        budgets: [
          {
            feature: "geometry",
            metric: "position-m",
            maximum: 1e-6,
            coverage: "sampled",
          },
        ],
        limits: { outputBytes: 1024 * 1024, captureBytes: 4096, samples: 1 },
      },
      source: {
        acquire(): IAutoMovieExportSource.IGeneration {
          return {
            revision: "sedan",
            basis: "right-handed-y-up",
            metersPerUnit: 1,
            captureBytes: 0,
            models: [model],
            scenes: [],
            production: null,
            clips: [],
            resources: [],
            outcomes: [],
            release(): void {
              ++releases;
            },
          };
        },
      },
    },
  );
  assert.ok(admitted.success);
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  // Replace the reader's accepted layout while the first delivery is still pinned.
  const next: AutoMovieArchetypeCar.IView = reader.edit(
    { kind: "sedan", model: "camry" },
    42,
  );
  const replacement: ReturnType<typeof next.read<"model">> = next.read({
    type: "model",
  });
  assert.ok(replacement.success);
  assert.notEqual(
    AutoMovieArchetypeCar.vehicle(replacement.value).wheelbase,
    chassis.wheelbase,
  );
  const result: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(result.success && !result.value.cleanupError);
  assert.equal(releases, 1);
  const { files, report } = result.value;
  assert.equal(files[0]!.name, "scene.gltf");
  const doc: IVehicleDocument = JSON.parse(
    new TextDecoder().decode(files[0]!.bytes),
  );
  const geometry: IAutoMovieExportOutcome[] = report.outcomes.filter(
    (item: IAutoMovieExportOutcome): boolean => item.feature === "geometry",
  );
  assert.equal(geometry.length, model.parts.length);
  for (const axle of ["front", "rear"]) {
    for (const side of ["left", "right"]) {
      const id: string = `wheel-${axle}-${side}`;
      const binding: IAutoMovieExportOutcome | undefined = geometry.find(
        (item: IAutoMovieExportOutcome): boolean => item.source.at(-1) === id,
      );
      assert.ok(binding?.destination);
      const match: RegExpExecArray | null = /^\/nodes\/(\d+)$/u.exec(
        binding.destination.pointer,
      );
      assert.ok(match);
      const node: IVehicleDocument["nodes"][number] | undefined = doc.nodes[Number(
        match[1],
      )];
      assert.ok(node?.matrix && node.mesh !== undefined);
      // The authored origin bisects both the track and the wheelbase. The
      // recipient may round each translation to binary32 before drawing.
      assert.equal(
        Math.fround(node.matrix[12]!),
        Math.fround(chassis.track * (side === "left" ? 0.5 : -0.5)),
        id,
      );
      assert.equal(
        Math.fround(node.matrix[13]!),
        Math.fround(chassis.wheels[0]!.radius),
        id,
      );
      assert.equal(
        Math.fround(node.matrix[14]!),
        Math.fround(chassis.wheelbase * (axle === "front" ? 0.5 : -0.5)),
        id,
      );
    }
  }
}

interface IVehicleDocument {
  nodes: { mesh?: number; matrix?: number[] }[];
}
