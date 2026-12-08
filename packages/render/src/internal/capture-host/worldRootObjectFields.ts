import type { WorldRootFields } from "./WorldRootFields";

export function worldRootObjectFields(
  value: unknown,
): WorldRootFields | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as WorldRootFields)
    : undefined;
}
