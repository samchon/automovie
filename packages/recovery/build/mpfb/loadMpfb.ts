import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import type { IMpfb } from "./IMpfb";
import type { IMpfbTarget } from "./IMpfbTarget";
import { buildMpfb } from "./buildMpfb";

/**
 * Load the CC0 HM08 body and macro targets from a pinned MPFB2 checkout.
 *
 * Source: https://github.com/makehumancommunity/mpfb2/tree/d9648f3257a0b9712281d466245f30d656250154/src/mpfb/data
 * The caller verifies the source archive. The generator retains only the
 * prepared body, faces and displacements after the last file is decoded.
 */
export async function loadMpfb(root: string): Promise<IMpfb> {
  const data: string = path.join(root, "src/mpfb/data");
  const macros: string = path.join(data, "targets/macrodetails");
  const model: IMpfb = await buildMpfb(
    await readFile(path.join(data, "3dobjs/base.obj"), "utf8"),
    await readFile(path.join(macros, "macro.json"), "utf8"),
    targets(macros),
  );
  if (model.faces.length !== 13378 || model.vertexCount !== 13380)
    throw new Error("Expected the complete HM08 body topology.");
  return model;
}

/** Traverse the four pinned families in a repeatable accumulation order. */
async function* targets(root: string): AsyncGenerator<IMpfbTarget> {
  for (const folder of ["", "height", "proportions"]) {
    const dir: string = path.join(root, folder);
    const files: string[] = (await readdir(dir))
      .filter((file: string): boolean => file.endsWith(".target.gz"))
      .sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
    // Base ancestry and universal, then height, then non-infant proportions.
    const expected: number = folder === "" ? 96 : folder === "height" ? 144 : 108;
    if (files.length !== expected)
      throw new Error(`Expected ${expected} MPFB2 displacements in ${dir}.`);
    for (const file of files)
      yield {
        name: file.slice(0, -".target.gz".length),
        text: gunzipSync(await readFile(path.join(dir, file))).toString("utf8"),
      };
  }
}
