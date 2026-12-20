import { AutoMovieGeometryRandom } from "@automovie/geometry";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import type { IMpfb } from "./mpfb/IMpfb";
import type { IFaceSample } from "../src/internal/photo-training/IFaceSample";
import { sampleFace } from "../src/internal/photo-training/sampleFace";

/**
 * Apply the CC0 signed modifier pairs in MPFB2 d9648f3 targets/target.json.
 * Each axis has an independent Philox stream per partition. The distribution
 * explores the slider domain and makes no population prevalence claim.
 * Consume the private mesh only after its body profile has been measured.
 */
export async function prepareFaceSampler(root: string, body: IMpfb) {
  const keys = [
    "eyes/l-eye-scale", "eyes/r-eye-scale",
    "mouth/mouth-scale-horiz", "mouth/mouth-lowerlip-height",
    "nose/nose-scale-vert", "nose/nose-scale-depth",
  ];
  async function load(name: string) {
    const file = path.join(root, "src/mpfb/data/targets", name + ".target.gz");
    const delta = body.displacement(gunzipSync(await readFile(file)).toString("utf8"));
    if (!delta.offsets.length) throw new Error("Empty MPFB2 facial target " + name);
    return delta;
  }
  const axes = await Promise.all(keys.map(async key => ({
    key, negative: await load(key + "-decr"), positive: await load(key + "-incr"),
  })));
  return (partition: "training" | "validation" | "boundary") => {
    const streams = axes.map(({ key }) =>
      AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed("face-v1", partition, key)));
    return (vertices: Float64Array, index: number): IFaceSample => {
      for (const [axis, pair] of axes.entries()) {
        const control = 2 * streams[axis].float(index) - 1;
        const { offsets, values } = control < 0 ? pair.negative : pair.positive;
        const weight = Math.abs(control);
        for (let j = 0; j < offsets.length; ++j)
          for (let k = 0; k < 3; ++k)
            vertices[offsets[j] + k] += weight * values[3 * j + k];
      }
      return sampleFace(vertices);
    };
  };
}
