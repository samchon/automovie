import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Validate every vertex and face, including those outside the trial's swept box. */
export function readGarmentBank(
  motion: Contact.IMotion,
  path: string,
  offset: number,
  stream: boolean,
  reject: (path: string, reason: string) => void,
  snapshot?: Uint32Array,
): { faces: number[][]; scale: number } {
  const maximum: number = powBinary64(Number.MAX_VALUE, 1 / 8) / 16;
  let scale: number = 1;
  const { start, end, indices, deviation } = motion;
  if (!(deviation >= 0 &&
    Number.isFinite(deviation)))
    reject(path + ".deviation", "Invalid chord error.");
  const local = motion.vertexDeviations;
  if (local !== undefined) {
    if (local.length !== start.length / 3)
      reject(path + ".vertexDeviations", "Expected one bound per physical point.");
    else for (let i = 0; i < local.length; ++i)
      if (!(local[i]! >= 0 && local[i]! <= deviation)) {
        reject(
          path + ".vertexDeviations[" + i + "]",
          "Bound outside the broad-phase envelope.",
        );
        break;
      }
  }
  if (start.length !== end.length || !start.length || start.length % 3)
    reject(path, "Expected matching nonempty XYZ buffers.");
  for (const key of ["start", "end"] as const)
    for (let i: number = 0; i < motion[key].length; ++i) {
      const value: number = Math.abs(motion[key][i]!);
      // Keep cross products, squared normals and plane tests representable.
      if (!(value <= maximum)) {
        reject(path + "." + key + "[" + i + "]", "Unrepresentable coordinate.");
        break;
      }
      scale = Math.max(scale, value);
    }
  const result: number[][] = [];
  if (!indices.length || indices.length % 3)
    reject(path + ".indices", "Expected triangle triples.");
  for (let i: number = 0; i + 2 < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (a === b || b === c || c === a || ![a, b, c].every((
      j: number,
    ): boolean =>
      Number.isInteger(j) && j >= 0 && j < start.length / 3))
      reject(path + ".indices[" + i + "]", "Invalid physical triangle.");
    else if (snapshot) {
      snapshot[i] = a;
      snapshot[i + 1] = b;
      snapshot[i + 2] = c;
    } else if (!stream) result.push([a + offset, b + offset, c + offset]);
  }
  return { faces: result, scale };
}
