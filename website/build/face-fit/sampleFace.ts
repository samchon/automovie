import { AutoMovieCoreRandom } from "@automovie/core";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import { FACE_AXES, faceProjection, type IFaceSites, type IPoint, type IProjection } from "../../src/recovery/internal/face-fit/faceProjection";
import type { IMpfb } from "../mpfb/buildMpfb";

export interface IFaceSample {
  projection: IProjection;
  lengths: number[];
}

/**
 * Use the HM08 vertex definitions in packages/human/src/executable/convertHumanFaceUnits.ts
 * and its generated mirror indices in HUMAN_FACE_UNITS_HM08.ts. MPFB mesh()
 * returns metres with Z up. Project orthographically along Y, retaining Y
 * only when computing synthetic labels. No HD triangle indices are involved.
 */
export function sampleFace(vertices: Float64Array): IFaceSample {
  function site(i: number): IPoint {
    return { x: vertices[3 * i], y: vertices[3 * i + 2], depth: vertices[3 * i + 1] };
  }
  const upper = site(474);
  const lower = site(493);
  const sites: IFaceSites = {
    outerLeft: site(6807), outerRight: site(23), innerLeft: site(6855), innerRight: site(71),
    mouthLeft: site(7204), mouthRight: site(444), lip: site(495),
    root: site(132), base: site(5072),
    contact: {
      x: (upper.x + lower.x) / 2, y: (upper.y + lower.y) / 2, depth: (upper.depth + lower.depth) / 2,
    },
  };
  const projection = faceProjection(sites);
  const spatial = faceProjection(sites, true);
  if (!projection || !spatial) throw new Error("Degenerate HM08 face landmarks.");
  return { projection, lengths: spatial.spans.slice(0, FACE_AXES.length) };
}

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
      AutoMovieCoreRandom.createRandom(AutoMovieCoreRandom.deriveSeed("face-v1", partition, key)));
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
