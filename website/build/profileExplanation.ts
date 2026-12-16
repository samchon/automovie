import type { IProfileExplanation } from "./profileTypes.mjs";

import { profileField } from "./profileRequest";

/**
 * Retain an ordered prefix of schedule facts. Never forward a callback,
 * context, error payload, wall time or arbitrary user metadata to the host.
 */
export function recordProfileDecision(report: IProfileExplanation, event: unknown): void {
  if (report.events.length >= 4096) {
    ++report.omitted;
    return;
  }
  const row: IProfileExplanation["events"][number] = {};
  function scalars(value: unknown, names: readonly string[]): void {
    for (const name of names) {
      const field: unknown = profileField(value, name);
      if (typeof field === "number" || typeof field === "string") row[name] = field;
    }
  }
  function vector(value: unknown, key: string): boolean {
    const source: unknown = profileField(value, key);
    if (source === undefined) return true;
    const length: unknown = profileField(source, "length");
    if (typeof length !== "number" || !Number.isSafeInteger(length) || length < 0 || length > 64)
      return false;
    const items: number[] = [];
    for (let i: number = 0; i < length; ++i) {
      const item: unknown = profileField(source, String(i));
      if (typeof item !== "number") return false;
      items.push(item);
    }
    row[key] = items;
    return true;
  }
  scalars(event, [
    "type", "slot", "generation", "axis", "start", "reason", "ordinal", "sourceOrdinal",
    "cause", "severity", "filmTime", "previewEnd", "witness", "stage", "settlementCause",
  ]);
  const address: unknown = profileField(event, "execution") ?? profileField(event, "source");
  scalars(address, ["root", "stage", "consumer", "attempt", "callerAttempt", "placementAttempt", "pass"]);
  const cause: unknown = profileField(event, "causedBy");
  if (cause !== undefined)
    for (const field of ["performer", "act", "instance", "anchor"]) {
      const item: unknown = profileField(cause, field);
      if (typeof item === "number" || typeof item === "string") row["causedBy." + field] = item;
    }
  if (row.type === undefined || row.root === undefined || !vector(address, "path") ||
    !vector(address, "iterations") || !vector(event, "interval")) {
    ++report.omitted;
    return;
  }
  report.events.push(row);
}
