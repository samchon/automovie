import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import type { IMpfb } from "./IMpfb";
import type { IMpfbDesign } from "./IMpfbDesign";
import type { IMpfbTarget } from "./IMpfbTarget";
import { buildMpfb } from "./buildMpfb";

/**
 * Load the CC0 HM08 body and macro targets a design names from a local asset
 * directory.
 *
 * The caller verifies the source archive. The generator retains only the
 * prepared body, faces and displacements after the last file is decoded.
 */
export async function loadMpfb(
  root: string,
  design: IMpfbDesign,
): Promise<IMpfb> {
  const data: string = path.join(root, "src/mpfb/data");
  const macros: string = path.join(data, "targets/macrodetails");
  const model: IMpfb = await buildMpfb(
    await readFile(path.join(data, "3dobjs/base.obj"), "utf8"),
    await readFile(path.join(macros, "macro.json"), "utf8"),
    targets(macros, design.folders),
    design,
  );
  if (
    model.faces.length !== design.faces ||
    model.vertexCount !== design.vertices
  )
    throw new Error("Expected the complete body topology.");
  return model;
}

/** Traverse the target families in a repeatable accumulation order. */
async function* targets(
  root: string,
  folders: IMpfbDesign["folders"],
): AsyncGenerator<IMpfbTarget> {
  for (const folder of folders) {
    const dir: string = path.join(root, folder.path);
    const files: string[] = (await readdir(dir))
      .filter((file: string): boolean => file.endsWith(".target.gz"))
      .sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
    if (files.length !== folder.files)
      throw new Error(`Expected ${folder.files} HM08 displacements in ${dir}.`);
    for (const file of files)
      yield {
        name: file.slice(0, -".target.gz".length),
        text: gunzipSync(await readFile(path.join(dir, file))).toString("utf8"),
      };
  }
}
