import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

/**
 * Copy a skin's key source into memory that several threads can read.
 *
 * A thread that receives a view of a large buffer receives the whole buffer, so
 * every array is copied to its own. Where the environment allows shared memory,
 * all threads read that one copy; otherwise each message copies it again.
 */
export function shareSkinKeySource(
  source: AutoMovieGeometrySkinKeys.ISource,
): AutoMovieGeometrySkinKeys.ISource {
  const known: Map<object, unknown> = new Map();
  // Each thread prepares its own regions from the mesh.
  const { index: _index, ...plain } = source;
  return copy(plain) as AutoMovieGeometrySkinKeys.ISource;

  function copy(value: unknown): unknown {
    if (typeof value !== "object" || value === null) return value;
    const before: unknown = known.get(value);
    if (before !== undefined) return before;
    if (ArrayBuffer.isView(value)) {
      const from: Float64Array = value as Float64Array;
      const Kind = value.constructor as Float64ArrayConstructor;
      const shared: Float64Array =
        typeof SharedArrayBuffer === "undefined"
          ? new Kind(from.length)
          : new Kind(
              new SharedArrayBuffer(from.byteLength) as unknown as ArrayBuffer,
            );
      shared.set(from);
      known.set(value, shared);
      return shared;
    }
    const target: unknown[] | Record<string, unknown> = Array.isArray(value)
      ? []
      : {};
    known.set(value, target);
    if (Array.isArray(target))
      for (const one of value as unknown[]) target.push(copy(one));
    else
      for (const [key, one] of Object.entries(value)) target[key] = copy(one);
    return target;
  }
}
