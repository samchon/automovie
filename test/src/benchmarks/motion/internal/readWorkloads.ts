import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Load every workload of a folder, by its name.
 *
 * @throws {Error} When a file does not export exactly one, or two share a name.
 */
export async function readWorkloads(
  folder: string,
): Promise<ReadonlyMap<string, IMotionWorkload>> {
  const workloads: Map<string, IMotionWorkload> = new Map();
  const files: string[] = fs.readdirSync(folder)
    .filter((name: string): boolean => name.endsWith(".ts"))
    .sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
  for (const file of files) {
    const exported: unknown[] = Object.entries(await import(pathToFileURL(path.join(folder, file)).href))
      .filter(([name]: [string, unknown]): boolean => name === path.basename(file, ".ts"))
      .map(([, value]: [string, unknown]): unknown => value);
    if (exported.length !== 1)
      throw new Error(`${file} does not export the workload it is named after.`);
    const workload: IMotionWorkload = exported[0] as IMotionWorkload;
    if (workloads.has(workload.name))
      throw new Error(`Two workloads are named ${workload.name}.`);
    workloads.set(workload.name, workload);
  }
  return workloads;
}
