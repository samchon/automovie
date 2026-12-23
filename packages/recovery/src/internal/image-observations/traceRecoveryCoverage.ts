/** One outline of a coverage image, in pixels from the image's upper left corner. */
export interface IRecoveryCoverageOutline {
  /** Connected foreground region that the outline bounds. */
  part: number;

  /** Whether the outline bounds a hole of its part. */
  hole: boolean;

  /** Whether the outline ends at the frame, where the picture cuts the part. */
  cropped: boolean;

  /**
   * Image points in order, with the foreground on the left as the picture is
   * seen. A closed outline does not repeat its first point.
   */
  points: [number, number][];

  /** Standard deviation of each point along its pixel edge, in pixels. */
  errors: number[];
}

/**
 * Traces every edge of a sampled coverage image at one level.
 *
 * Marching squares: pixel centres are the samples, an edge crosses between two
 * neighbours by linear interpolation, and the mean of the four samples decides
 * an ambiguous cell. The outlines have any number of parts, holes and open ends
 * at the frame. Outlines that the frame cuts are joined along the frame to find
 * the part they bound. A hole belongs to the part on its left.
 *
 * @param field Samples in row order.
 * @param width Samples in a row.
 * @param height Rows.
 * @param level Foreground is every sample at or above this value.
 * @param step Distance between neighbouring values that the samples can take.
 *   With only two values it is their difference, and the edge can lie anywhere
 *   between two pixel centres.
 * @returns The outlines, ordered by part.
 */
export function traceRecoveryCoverage(
  field: ArrayLike<number>,
  width: number,
  height: number,
  level: number,
  step: number,
): IRecoveryCoverageOutline[] {
  if (width < 2 || height < 2) return [];
  const size: number = width * height;
  const inside = (row: number, column: number): boolean => field[row * width + column]! >= level;

  // An edge is named by its first sample: horizontal ones first, then vertical.
  const next: Int32Array = new Int32Array(2 * size).fill(-1);
  const entered: Uint8Array = new Uint8Array(2 * size);
  for (let row: number = 0; row + 1 < height; ++row)
    for (let column: number = 0; column + 1 < width; ++column) {
      const at: number = row * width + column;
      // Counterclockwise as seen: upper left, lower left, lower right, upper right.
      const corners: number[] = [at, at + width, at + width + 1, at + 1];
      const edges: number[] = [size + at, at + width, size + at + 1, at];
      const signs: boolean[] = corners.map((sample: number): boolean => field[sample]! >= level);
      const leaving: number[] = [];
      for (let k: number = 0; k < 4; ++k)
        if (signs[k]! && !signs[(k + 1) % 4]!) leaving.push(k);
      if (leaving.length === 0) continue;
      const joined: boolean =
        leaving.length === 1 ||
        corners.reduce((sum: number, sample: number): number => sum + field[sample]!, 0) / 4 >= level;
      for (const k of leaving) {
        // Joined foreground passes the background corner, separate foreground its own.
        const direction: number = joined ? 1 : 3;
        let other: number = (k + direction) % 4;
        while (signs[other]! || !signs[(other + 1) % 4]!) other = (other + direction) % 4;
        next[edges[k]!] = edges[other]!;
        entered[edges[other]!] = 1;
      }
    }

  function crossing(edge: number): { point: [number, number]; error: number } {
    const vertical: boolean = edge >= size;
    const at: number = vertical ? edge - size : edge;
    const row: number = Math.floor(at / width);
    const column: number = at - row * width;
    const a: number = field[at]!;
    const b: number = field[at + (vertical ? width : 1)]!;
    const t: number = (level - a) / (b - a);
    return {
      point: vertical ? [column + 0.5, row + 0.5 + t] : [column + 0.5 + t, row + 0.5],
      error: Math.min(1, step / Math.abs(b - a)) / Math.sqrt(12),
    };
  }

  const owner: Int32Array = new Int32Array(2 * size).fill(-1);
  const outlines: IRecoveryCoverageOutline[] = [];
  const chains: number[][] = [];
  function follow(start: number, cropped: boolean): void {
    const chain: number[] = [];
    const outline: IRecoveryCoverageOutline = { part: -1, hole: false, cropped, points: [], errors: [] };
    for (let edge: number = start; edge !== -1 && owner[edge] === -1; edge = next[edge]!) {
      owner[edge] = outlines.length;
      chain.push(edge);
      const { point, error } = crossing(edge);
      outline.points.push(point);
      outline.errors.push(error);
    }
    outlines.push(outline);
    chains.push(chain);
  }
  for (let edge: number = 0; edge < 2 * size; ++edge)
    if (next[edge] !== -1 && entered[edge] === 0) follow(edge, true);
  const cut: number = outlines.length;
  for (let edge: number = 0; edge < 2 * size; ++edge)
    if (next[edge] !== -1 && owner[edge] === -1) follow(edge, false);

  // Along the frame, counterclockwise as seen, foreground runs from one open end to the next start.
  let parts: number = 0;
  const frame: number[] = [];
  for (let row: number = 0; row + 1 < height; ++row) frame.push(size + row * width);
  for (let column: number = 0; column + 1 < width; ++column) frame.push((height - 1) * width + column);
  for (let row: number = height - 2; row >= 0; --row) frame.push(size + row * width + width - 1);
  for (let column: number = width - 2; column >= 0; --column) frame.push(column);
  const ends: number[] = frame.filter((edge: number): boolean => owner[edge] !== -1);
  const after: Map<number, number> = new Map();
  for (let k: number = 0; k < ends.length; ++k)
    if (next[ends[k]!] === -1) after.set(owner[ends[k]!]!, owner[ends[(k + 1) % ends.length]!]!);
  for (let k: number = 0; k < cut; ++k) {
    if (outlines[k]!.part !== -1) continue;
    for (let at: number = k; outlines[at]!.part === -1; at = after.get(at)!) outlines[at]!.part = parts;
    ++parts;
  }
  // Without an open outline a foreground frame is one part that no outline bounds.
  const whole: number = ends.length === 0 && inside(0, 0) ? parts++ : -1;

  /** The leftmost horizontal edge of a closed outline. A hole has its foreground on the left. */
  function leftmost(outline: number): number {
    let first: number = -1;
    for (const edge of chains[outline]!)
      if (edge < size && (first === -1 || edge % width < first % width)) first = edge;
    return first;
  }
  const holes: number[] = [];
  for (let k: number = cut; k < outlines.length; ++k)
    if (field[leftmost(k)]! >= level) {
      outlines[k]!.hole = true;
      holes.push(k);
    } else outlines[k]!.part = parts++;

  /** The outline or frame that the foreground left of a hole reaches. */
  function neighbour(hole: number): number {
    const first: number = leftmost(hole);
    const row: number = Math.floor(first / width);
    let column: number = first % width;
    while (column > 0 && inside(row, column - 1)) --column;
    if (column > 0) return owner[row * width + column - 1]!;
    if (ends.length === 0) return -1;
    let k: number = row;
    while (owner[frame[k % frame.length]!] === -1) ++k;
    return owner[frame[k % frame.length]!]!;
  }
  for (const start of holes) {
    const path: number[] = [];
    let at: number = start;
    while (at !== -1 && outlines[at]!.part === -1) {
      path.push(at);
      at = neighbour(at);
    }
    const part: number = at === -1 ? whole : outlines[at]!.part;
    for (const hole of path) outlines[hole]!.part = part;
  }
  return outlines.sort(
    (a: IRecoveryCoverageOutline, b: IRecoveryCoverageOutline): number =>
      a.part - b.part || Number(a.hole) - Number(b.hole),
  );
}
