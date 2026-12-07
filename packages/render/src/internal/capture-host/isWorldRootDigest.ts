import { WORLD_ROOT_SHA256_PATTERN } from "./WORLD_ROOT_SHA256_PATTERN";

export function isWorldRootDigest(value: unknown): value is string {
  return typeof value === "string" && WORLD_ROOT_SHA256_PATTERN.test(value);
}
