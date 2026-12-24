import { AutoMovieGeometryRandom } from "@automovie/geometry";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import type { IFaceDesign } from "./IFaceDesign";
import type { IFaceSample } from "./IFaceSample";
import type { IMpfb } from "./mpfb/IMpfb";
import type { IMpfbDelta } from "./mpfb/IMpfbDelta";
import { sampleFace } from "./sampleFace";

/**
 * Vary a face by the signed modifier pairs its design names.
 *
 * Each modifier has an independent Philox stream per partition. The
 * distribution explores the slider domain and makes no population prevalence
 * claim. Consume the private mesh only after its body profile has been measured.
 */
export async function prepareFaceSampler(
  root: string,
  body: IMpfb,
  design: Pick<IFaceDesign, "seed" | "modifiers" | "sites">,
): Promise<(
  partition: string,
) => (
  vertices: Float64Array,
  index: number,
) => IFaceSample> {
  async function load(name: string): Promise<IMpfbDelta> {
    const file: string = path.join(
      root,
      "src/mpfb/data/targets",
      name + ".target.gz",
    );
    const delta: IMpfbDelta = body.displacement(
      gunzipSync(await readFile(file)).toString("utf8"),
    );
    if (!delta.offsets.length)
      throw new Error("Empty MPFB2 facial target " + name);
    return delta;
  }
  const axes = await Promise.all(
    design.modifiers.map(async (key: string) => ({
      key,
      negative: await load(key + "-decr"),
      positive: await load(key + "-incr"),
    })),
  );
  return (partition: string) => {
    const streams = axes.map(({ key }) =>
      AutoMovieGeometryRandom.createRandom(
        AutoMovieGeometryRandom.deriveSeed(design.seed, partition, key),
      ),
    );
    return (vertices: Float64Array, index: number): IFaceSample => {
      for (const [axis, pair] of axes.entries()) {
        const control: number = 2 * streams[axis]!.float(index) - 1;
        const { offsets, values }: IMpfbDelta = control < 0
          ? pair.negative
          : pair.positive;
        const weight: number = Math.abs(control);
        for (let j: number = 0; j < offsets.length; ++j)
          for (let k: number = 0; k < 3; ++k)
            vertices[offsets[j]! + k]! += weight * values[3 * j + k]!;
      }
      return sampleFace(vertices, design.sites);
    };
  };
}
