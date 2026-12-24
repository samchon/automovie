import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerFinding,
  IAutoMovieExportOutcome,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { deliverExport } from "./internal/deliverExport";
import { exportSedan } from "./internal/exportSedan";

/** Check the installed construction and delivery packages against the same wheel centres. */
export async function test_sdk_export_vehicle(): Promise<void> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const built: ReturnType<typeof compiler.model.compile> = compiler.model.compile(
    exportSedan(),
  );
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const scene: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, IAutoMovieModel | null> =
    compiler.model.product(built.value, { type: "scene" });
  const gear: IAutoMovieResult<
    IAutoMovieModelProducts["runningGear"],
    IAutoMovieCompilerFinding,
    IAutoMovieModelProducts["runningGear"] | null
  > =
    compiler.model.product(built.value, { type: "runningGear" });
  compiler.close();
  if (!scene.success) assert.fail(JSON.stringify(scene.errors));
  if (!gear.success) assert.fail(JSON.stringify(gear.errors));
  const model: IAutoMovieModel = scene.value;
  const chassis: IAutoMovieModelProducts["runningGear"] = gear.value;
  assert.ok(chassis !== null && chassis.type === "ackermann");
  let releases: number = 0;
  const { files, report } = await deliverExport(
    AutoMovieExport.model({
      model,
      format: "gltf",
      recipient: "glTF 2.0",
      generation: {
        release(): void {
          ++releases;
        },
      },
    }),
  );
  assert.equal(releases, 1);
  assert.equal(files[0]!.name, "scene.gltf");
  const doc: IVehicleDocument = JSON.parse(
    new TextDecoder().decode(files[0]!.bytes),
  );
  const geometry: IAutoMovieExportOutcome[] = report.outcomes.filter(
    (item: IAutoMovieExportOutcome): boolean => item.feature === "geometry",
  );
  assert.equal(geometry.length, model.parts.length);
  const centres: IAutoMovieVector3[] = [];
  for (const { spin, radius } of chassis.wheels) {
    const joint: IAutoMovieAffordance | undefined = built.value.model.affordances.find(
      ({ id }): boolean => id === spin,
    );
    if (joint === undefined) assert.fail(spin);
    const parts: readonly string[] = joint.parts ?? [];
    assert.ok(parts.length > 0, spin);
    const centre: IAutoMovieVector3 = joint.frame.translation;
    // The wheel stands on the ground that the model is declared on.
    assert.equal(Math.fround(centre.y), Math.fround(radius), spin);
    centres.push(centre);
    for (const id of parts) {
      const binding: IAutoMovieExportOutcome | undefined = geometry.find(
        (item: IAutoMovieExportOutcome): boolean => item.source.at(-1) === id,
      );
      const match: RegExpExecArray | null = /^\/nodes\/(\d+)$/u.exec(
        binding?.destination?.pointer ?? "",
      );
      assert.ok(match, id);
      const node: IVehicleDocument["nodes"][number] | undefined = doc.nodes[Number(
        match[1],
      )];
      assert.ok(node?.matrix && node.mesh !== undefined, id);
      // The recipient may round each translation to binary32 before drawing.
      const { x, y, z }: IAutoMovieVector3 = model.parts.find(
        (part) => part.id === id,
      )!.transform!.translation;
      assert.deepEqual(
        node.matrix.slice(12, 15).map(Math.fround),
        [x, y, z].map(Math.fround),
        id,
      );
      // Every part that spins has its origin on the axle, which runs across the car.
      assert.equal(Math.fround(y), Math.fround(centre.y), id);
      assert.equal(Math.fround(z), Math.fround(centre.z), id);
    }
  }
  // The spread of the wheels needs no origin in the middle of the car. Its two
  // places and their difference round a few units of the last place.
  assert.ok(
    Math.abs(spread(centres.map(({ x }): number => x)) - chassis.track) <= 4 * Number.EPSILON,
  );
  assert.ok(
    Math.abs(spread(centres.map(({ z }): number => z)) - chassis.wheelbase) <= 4 * Number.EPSILON,
  );
}

/** The distance between the ends of a set of coordinates. */
function spread(values: readonly number[]): number {
  return Math.max(...values) - Math.min(...values);
}

interface IVehicleDocument {
  nodes: { mesh?: number; matrix?: number[] }[];
}
