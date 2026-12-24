import type { IMpfbDelta } from "./IMpfbDelta";
import type { IMpfbGeometry } from "./IMpfbGeometry";
import { appendMetres } from "./appendMetres";

/** Target indices start at zero, unlike face references in the OBJ. */
export function readMpfbDelta(
  text: string,
  geometry: IMpfbGeometry,
): IMpfbDelta {
  const offsets: number[] = [];
  const values: number[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed: string = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith('"'))
      continue;
    const row: string[] = trimmed.split(/\s+/);
    const index: number = Number(row[0]);
    if (
      row.length !== 4 ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= geometry.sourceCount
    )
      throw new Error(`Invalid HM08 target row ${trimmed}.`);
    if (3 * index >= geometry.base.length) continue;
    offsets.push(3 * index);
    appendMetres(values, row);
  }
  return {
    offsets: Uint32Array.from(offsets),
    values: Float64Array.from(values),
  };
}
