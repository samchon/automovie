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
  includeSessions = false,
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
  if (!includeSessions) return workloads;
  const { sessions } = await import("./sessions.ts");
  const { plan } = await import("./plan.ts");
  const { footing } = await import("./footing.ts");
  const { loose } = await import("./loose.ts");
  if (workloads.has(loose.name)) throw new Error("Duplicate loose workload");
  workloads.set(loose.name, loose);
  if (workloads.has(footing.name))
    throw new Error("Duplicate footing workload");
  workloads.set(footing.name, footing);
  if (workloads.has(plan.name)) throw new Error("Duplicate plan workload");
  workloads.set(plan.name, plan);
  if (workloads.has(sessions.name))
    throw new Error("Duplicate sessions workload");
  workloads.set(sessions.name, sessions);
  return workloads;
}
