import assert from "node:assert/strict";

import type { IExportVehicle } from "./IExportVehicle";
import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import { readGltfJson } from "./readGltfJson";

/**
 * Compare every part of a driven vehicle in both readers with its source, and
 * ask of each wheel that it rolls: the way of the vehicle is the way of the rim.
 *
 * @param pointers Node of each part in the order of `source.parts`.
 */
export async function inspectNativeVehicle(
  source: IExportVehicle,
  pointers: readonly string[],
  { files, blender, godot }: INativeImport,
): Promise<void> {
  const document: { nodes: { name?: string }[] } = readGltfJson(
    files[0]!.bytes,
  );
  const names: string[] = pointers.map((pointer: string): string => {
    const name: string | undefined = document.nodes[Number(pointer.slice("/nodes/".length))]?.name;
    assert.ok(name, pointer);
    return plain(name);
  });
  assert.equal(
    new Set(names).size,
    names.length,
    "Two parts have one name in the readers.",
  );
  const args: string[] = ["parts", ...source.seconds.map(String)];
  const author: { meshes: IPart[] } = await blender(args);
  const runtime: IGodotScene<IPart, never> = await godot(args);
  for (
    const [reader, meshes] of
    [
      ["Blender", author.meshes],
      ["Godot", runtime.meshes],
    ] as const
  ) {
    const found: ReadonlyMap<string, number[][]> = new Map(meshes.map((
      { name, samples }: IPart,
    ): [string, number[][]] => [
      plain(name),
      // The authoring reader turns the file's +Y up into its own +Z up.
      reader === "Blender" ? samples.map((sample: number[]): number[] => [0, 3, 6].flatMap((
        i: number,
      ): number[] =>
        [sample[i]!, sample[i + 2]!, -sample[i + 1]!])) : samples,
    ]));
    const placed: number[][][] = names.map((name: string): number[][] => {
      const samples: number[][] | undefined = found.get(name);
      assert.equal(
        samples?.length,
        source.seconds.length,
        `${reader} lost ${name} of ${source.name}.`,
      );
      return samples;
    });
    checkPlaces(source, placed, reader);
  }
}

/** One part in a reader: at each second its origin, then its x and its y axis. */
interface IPart {
  readonly name: string;
  readonly samples: number[][];
}

/** Both readers replace what their own names may not hold. */
function plain(name: string): string {
  return name.replace(/[^\p{L}\p{N}]/gu, "_");
}

function checkPlaces(
  source: IExportVehicle,
  placed: readonly number[][][],
  reader: string,
): void {
  const extent: number = source.nodes.flat().reduce(
    (most: number, world: readonly number[]): number =>
      Math.max(
        most,
        Math.abs(world[12]!),
        Math.abs(world[13]!),
        Math.abs(world[14]!),
      ),
    1,
  );
  // Eight binary32 steps at the farthest coordinate cover the parent transform and its product.
  const limit: number = 8 * 2 ** (Math.floor(Math.log2(extent)) - 23);
  for (const [k, samples] of placed.entries())
    for (const [i, sample] of samples.entries()) {
      const world: readonly number[] = source.nodes[i]![k]!;
      for (const [from, to] of [
        [12, 0],
        [0, 3],
        [4, 6],
      ] as const) {
        const error: number = Math.hypot(
          ...[0, 1, 2].map((axis: number): number => world[from + axis]! - sample[to + axis]!),
        );
        assert.ok(
          error <= limit,
          `${reader}: ${source.name} ${source.parts[k]} is ${error} off at ${source.seconds[i]} s.`,
        );
      }
    }
  const turning: ReadonlySet<string> = new Set(
    source.wheels.flatMap(({ parts }): readonly string[] => parts),
  );
  const still: number = source.parts.findIndex(
    (id: string): boolean => !turning.has(id),
  );
  assert.ok(still >= 0, "No part shows the way of the vehicle.");
  const way: readonly number[] = placed[still]!.map(
    (sample: number[]): number => sample[2]! - placed[still]![0]![2]!,
  );
  assert.ok(way.at(-1)! > limit, "The vehicle stands.");
  let wheels: number = 0;
  for (const { radius, parts } of source.wheels)
    for (const id of parts) {
      const k: number = source.parts.indexOf(id);
      if (k < 0) continue;
      ++wheels;
      const slip = (rim: number): number => placed[k]!.reduce(
        (most: number, sample: number[], i: number): number =>
          Math.max(
            most,
            Math.abs(way[i]! - rim * turnAbout(placed[k]![0]!, sample)),
          ),
        0,
      );
      assert.ok(
        slip(radius) <= limit,
        `${reader}: ${id} of ${source.name} slips ${slip(radius)} m.`,
      );
      // The comparison sees a wheel that turns five percent too fast.
      assert.ok(slip(1.05 * radius) > limit);
    }
  assert.ok(wheels >= source.wheels.length, "A wheel has no part of its own.");
}

/** Radians that a part has turned about the model's X since its first sample, forward positive. */
function turnAbout(first: readonly number[], now: readonly number[]): number {
  // Take the axis of the part that lies nearer to the plane of the turn.
  const i: number = Math.hypot(first[4]!, first[5]!) > Math.hypot(first[7]!, first[8]!)
    ? 4
    : 7;
  return Math.atan2(
    first[i]! * now[i + 1]! - first[i + 1]! * now[i]!,
    first[i]! * now[i]! + first[i + 1]! * now[i + 1]!,
  );
}
