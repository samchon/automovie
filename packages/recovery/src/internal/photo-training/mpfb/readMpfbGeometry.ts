import type { IMpfbGeometry } from "./IMpfbGeometry";
import { appendMetres } from "./appendMetres";

/**
 * Read the named group of an OBJ that stores the body first, followed by rig and
 * clothing helpers.
 */
export function readMpfbGeometry(obj: string, group: string): IMpfbGeometry {
  const vertices: number[] = [];
  const faces: number[][] = [];
  const body: Set<number> = new Set();
  let count: number = 0;
  let active: boolean = false;
  for (const line of obj.split(/\r?\n/)) {
    if (line.startsWith("v ")) {
      const row: string[] = line.trim().split(/\s+/);
      if (row.length !== 4) throw new Error("Invalid HM08 vertex.");
      appendMetres(vertices, row);
    } else if (line.startsWith("g ")) active = line.trim() === "g " + group;
    else if (active && line.startsWith("f ")) {
      const face: number[] = line
        .trim()
        .split(/\s+/)
        .slice(1)
        .map((field: string): number => Number(field.split("/")[0]) - 1);
      if (face.length !== 4 || new Set(face).size !== 4)
        throw new Error("Expected a body quad with four distinct vertices.");
      for (const index of face) {
        if (
          !Number.isInteger(index) ||
          index < 0 ||
          index >= vertices.length / 3
        )
          throw new Error("Invalid HM08 body index.");
        count = Math.max(count, index + 1);
        body.add(index);
      }
      faces.push(face);
    }
  }
  if (count === 0 || body.size !== count)
    throw new Error("Expected a contiguous HM08 body vertex range.");
  return {
    base: Float64Array.from(vertices.slice(0, count * 3)),
    sourceCount: vertices.length / 3,
    faces,
  };
}
