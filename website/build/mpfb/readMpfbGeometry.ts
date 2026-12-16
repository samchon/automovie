/** Body-only OBJ topology with offsets into packed XYZ triples. */
export interface IMpfbGeometry {
  base: Float64Array;
  faces: number[][];
  sourceCount: number;
}

/** Only vertices moved by this target occupy entries. */
export interface IMpfbDelta {
  offsets: Uint32Array;
  values: Float64Array;
}

/** The pinned OBJ stores the body first, followed by rig and clothing helpers. */
export function readMpfbGeometry(obj: string): IMpfbGeometry {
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
    } else if (line.startsWith("g ")) active = line.trim() === "g body";
    else if (active && line.startsWith("f ")) {
      const face: number[] = line
        .trim()
        .split(/\s+/)
        .slice(1)
        .map((field: string): number => Number(field.split("/")[0]) - 1);
      if (face.length !== 4 || new Set(face).size !== 4)
        throw new Error("Expected a body quad with four distinct vertices.");
      for (const index of face) {
        if (!Number.isInteger(index) || index < 0 || index >= vertices.length / 3)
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

/** Target indices start at zero, unlike face references in the OBJ. */
export function readMpfbDelta(text: string, geometry: IMpfbGeometry): IMpfbDelta {
  const offsets: number[] = [];
  const values: number[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed: string = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith('"')) continue;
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
  return { offsets: Uint32Array.from(offsets), values: Float64Array.from(values) };
}

/** Rotate the source's Y-up decimetres into right-handed Z-up metres. */
function appendMetres(out: number[], row: string[]): void {
  const x: number = Number(row[1]);
  const y: number = Number(row[2]);
  const z: number = Number(row[3]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
    throw new Error("Expected finite HM08 coordinates.");
  out.push(x / 10, -z / 10, y / 10);
}
