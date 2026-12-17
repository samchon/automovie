import { isDeepStrictEqual } from "node:util";

import type { IModelTrial } from "./IModelTrial";

/**
 * Return every incompatibility before considering timings. Different source
 * revisions may be compared, but each must be recorded. Empty observations
 * cannot establish a match even when both runs lacked the same evidence.
 */
export function compareModelTrials(a: IModelTrial, b: IModelTrial): string[] {
  const problems: string[] = [];
  for (const [side, row] of [
    ["baseline", a],
    ["candidate", b],
  ] as const) {
    for (
      const key of
      ["revision", "subject", "stage", "cache", "inputs", "topology", "detail", "output"] as const
    )
      if (!row[key]?.trim()) problems.push(`${side}.${key}`);
    for (const key of ["requests", "parts", "witnesses"] as const)
      if (
        !row[key]?.length ||
        row[key].some((text: string): boolean => !text.trim())
      )
        problems.push(`${side}.${key}`);
    for (const key of ["diagnostics", "contacts"] as const)
      if (!Array.isArray(row[key])) problems.push(`${side}.${key}`);
    for (const key of ["threads", "instances", "primitives"] as const)
      if (!Number.isSafeInteger(row[key]) || row[key] < 1)
        problems.push(`${side}.${key}`);
    if (
      row.stage === "capture" &&
      (!row.backend?.trim() ||
      !row.camera?.trim())
    )
      problems.push(`${side}.view`);
  }
  // Check the union to expose a field added on only one arm. Revisions
  // describe the implementations and are the only allowed difference.
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (
      key !== "revision" &&
      !isDeepStrictEqual(Reflect.get(a, key), Reflect.get(b, key))
    )
      problems.push(key);
  return problems;
}
