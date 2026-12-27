import type { IGarmentSheet } from "./IGarmentSheet";

/** Join the faces of a surface of `count` rows. A face with a repeated row is left out. */
export function prepareGarmentSheet(
  source: ArrayLike<number>,
  count: number,
): IGarmentSheet {
  const kept: number[] = [];
  const ordinals: number[] = [];
  for (let i: number = 0; i < source.length; i += 3) {
    const [a, b, c] = [source[i]!, source[i + 1]!, source[i + 2]!];
    if (a !== b && b !== c && c !== a) {
      kept.push(a, b, c);
      ordinals.push(i / 3);
    }
  }
  const indices: Uint32Array = Uint32Array.from(kept);
  const starts: Uint32Array = new Uint32Array(count + 1);
  const sides: Map<number, number> = new Map();
  let nonmanifold: number | undefined;
  for (let i: number = 0; i < indices.length; ++i) {
    const [row, next] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
    ++starts[row + 1]!;
    const side: number = Math.min(row, next) * count + Math.max(row, next);
    const uses: number = (sides.get(side) ?? 0) + 1;
    sides.set(side, uses);
    if (uses === 3) nonmanifold ??= ordinals[Math.floor(i / 3)]!;
  }
  for (let row: number = 0; row < count; ++row)
    starts[row +
    1]! += starts[row]!;
  const [faces, next] = [new Uint32Array(indices.length), starts.slice()];
  for (let i: number = 0; i < indices.length; ++i)
    faces[next[indices[i]!]!++] = Math.floor(i / 3);
  const rim: Uint8Array = new Uint8Array(count);
  for (const [side, uses] of sides)
    if (uses === 1) {
      rim[Math.floor(side / count)] = 1;
      rim[side % count] = 1;
    }
  const free = new Uint8Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const from: number = i - i % 3;
    const a: number = indices[from + (i + 1) % 3]!;
    const b: number = indices[from + (i + 2) % 3]!;
    if (sides.get(Math.min(a, b) * count + Math.max(a, b)) === 1) free[i] = 1;
  }
  return {
    indices,
    starts,
    faces,
    rim,
    free,
    ordinals: Uint32Array.from(ordinals),
    ...(nonmanifold !== undefined && { nonmanifold }),
  };
}
