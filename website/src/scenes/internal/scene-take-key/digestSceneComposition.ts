import { AutoMovieEngineRandom } from "@automovie/engine";

import type { IPlaygroundComposition } from "../../../playground/structures/IPlaygroundComposition";

/**
 * Digest a composition's content, as the 64-bit FNV-1a hash of its values in
 * sixteen lowercase hexadecimal digits: equal compositions give equal digests,
 * and a change to any field gives another, whichever record or address carried
 * the composition.
 *
 * The walk appends each value behind a kind tag and each string, array, typed
 * array and object behind its length, as Cortex's `MurmurHash::append` does for
 * each of a plug's inputs (ImageEngine/cortex
 * include/IECore/MurmurHash.inl:MurmurHash::append), so a string never folds
 * into the number it reads as, and no field's end moves into the next. A typed
 * array appends its element type and its elements' bytes; a plain object, every
 * own key in order with its value. Anything else, as a function, a map or a
 * class instance, is refused, never skipped.
 *
 * Distinct compositions can share a digest only by a hash collision. Equal
 * compositions written in another key order, or holding -0 for 0 or another
 * NaN, get another digest: a recomputed take, never a wrong one.
 *
 * @param composition The composition a take performs.
 * @returns The digest.
 * @throws {Error} When the composition holds a value the walk cannot encode.
 */
export function digestSceneComposition(
  composition: IPlaygroundComposition,
): string {
  const view: DataView = new DataView(new ArrayBuffer(8));
  /** Yield a 32-bit length or count, least significant byte first. */
  function* count(value: number): Generator<number> {
    view.setUint32(0, value, true);
    for (let byte: number = 0; byte < 4; ++byte) yield view.getUint8(byte);
  }
  /** Yield a string's length and then its UTF-16 code units, low byte first. */
  function* text(value: string): Generator<number> {
    yield* count(value.length);
    for (let unit: number = 0; unit < value.length; ++unit) {
      const code: number = value.charCodeAt(unit);
      yield code;
      yield code >>> 8;
    }
  }
  /** Refuse what the walk cannot encode, rather than skip it. */
  function refuse(what: string): never {
    throw new Error(`The take key cannot encode ${what} in a composition`);
  }
  /** Yield one value's kind tag and content. */
  function* walk(value: unknown): Generator<number> {
    if (value === undefined) yield 0;
    else if (value === null) yield 1;
    else if (typeof value === "boolean") {
      yield 2;
      yield value ? 1 : 0;
    } else if (typeof value === "number") {
      yield 3;
      view.setFloat64(0, value, true);
      for (let byte: number = 0; byte < 8; ++byte) yield view.getUint8(byte);
    } else if (typeof value === "string") {
      yield 4;
      yield* text(value);
    } else if (Array.isArray(value)) {
      yield 5;
      yield* count(value.length);
      for (const item of value) yield* walk(item);
    } else if (ArrayBuffer.isView(value)) {
      // A typed array by its element type and its elements' bytes.
      yield 7;
      yield* text(value.constructor.name);
      yield* count(value.byteLength);
      yield* new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    } else if (
      typeof value === "object" &&
      [Object.prototype, null].includes(Object.getPrototypeOf(value))
    ) {
      const keys: (string | symbol)[] = Reflect.ownKeys(value);
      yield 6;
      yield* count(keys.length);
      for (const key of keys) {
        const field: PropertyDescriptor | undefined =
          Object.getOwnPropertyDescriptor(value, key);
        if (
          typeof key === "symbol" ||
          field === undefined ||
          !("value" in field)
        )
          refuse(`the accessor or symbol key ${String(key)}`);
        yield* text(key);
        yield* walk(field.value);
      }
    } else refuse(Object.prototype.toString.call(value));
  }
  return AutoMovieEngineRandom.hashFnv1a64(walk(composition));
}
