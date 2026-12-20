import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import { WORLD_ROOT_MAXIMUM_INPUT_FILES } from "./WORLD_ROOT_MAXIMUM_INPUT_FILES";
import type { WorldRootFields } from "./WorldRootFields";
import { isWorldRootDigest } from "./isWorldRootDigest";
import { worldRootObjectFields } from "./worldRootObjectFields";

export function readWorldRootInputs(
  value: unknown,
): readonly IAutoMovieRetainedWorldRootComparison.IInputFile[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > WORLD_ROOT_MAXIMUM_INPUT_FILES
  )
    return null;
  const inputs: IAutoMovieRetainedWorldRootComparison.IInputFile[] = [];
  const names: Set<string> = new Set();
  for (const item of value) {
    const fields: WorldRootFields | undefined = worldRootObjectFields(item);
    if (
      fields === undefined ||
      typeof fields.file !== "string" ||
      !fields.file.split("/").every(AutoMovieGeometryCaptureRecord.isFileName) ||
      !isWorldRootDigest(fields.beforeSha256) ||
      !isWorldRootDigest(fields.afterSha256) ||
      names.has(fields.file.toLowerCase())
    )
      return null;
    names.add(fields.file.toLowerCase());
    inputs.push({
      file: fields.file,
      beforeSha256: fields.beforeSha256,
      afterSha256: fields.afterSha256,
    });
  }
  return inputs;
}
