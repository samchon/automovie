import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type { IPlaygroundComposition } from "@automovie/gallery";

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
 * @todo Waits for the compiler to publish its digest of a value for the browser
 *   too. Then the key of a take is that digest and this walk goes.
 *
 * @param composition The composition a take performs.
 * @returns The digest.
 * @throws {Error} When the composition holds a value the walk cannot encode.
 */
export function digestSceneComposition(
  composition: IPlaygroundComposition,
): string {
  let bytes: Uint8Array = new Uint8Array(4096);
  let view: DataView = new DataView(bytes.buffer);
  let length: number = 0;

  function reserve(extra: number): void {
    const needed: number = length + extra;
    if (needed <= bytes.length) return;
    let capacity: number = bytes.length * 2;
    while (capacity < needed) capacity *= 2;
    const grown: Uint8Array = new Uint8Array(capacity);
    grown.set(bytes.subarray(0, length));
    bytes = grown;
    view = new DataView(grown.buffer);
  }

  /** Append a single byte. */
  function pushByte(byte: number): void {
    reserve(1);
    bytes[length++] = byte;
  }

  /** Append a 32-bit length or count, least significant byte first. */
  function pushCount(value: number): void {
    reserve(4);
    view.setUint32(length, value, true);
    length += 4;
  }

  /** Append a string's length and then its UTF-16 code units, low byte first. */
  function pushText(value: string): void {
    const units: number = value.length;
    reserve(4 + units * 2);
    view.setUint32(length, units, true);
    length += 4;
    for (let unit: number = 0; unit < units; ++unit) {
      const code: number = value.charCodeAt(unit);
      bytes[length++] = code & 0xff;
      bytes[length++] = code >>> 8;
    }
  }

  /** Refuse what the walk cannot encode, rather than skip it. */
  function refuse(what: string): never {
    throw new Error(`The take key cannot encode ${what} in a composition`);
  }

  /** Append one value's kind tag and content. */
  function walk(value: unknown): void {
    if (value === undefined) pushByte(0);
    else if (value === null) pushByte(1);
    else if (typeof value === "boolean") {
      reserve(2);
      bytes[length++] = 2;
      bytes[length++] = value ? 1 : 0;
    } else if (typeof value === "number") {
      reserve(9);
      bytes[length++] = 3;
      view.setFloat64(length, value, true);
      length += 8;
    } else if (typeof value === "string") {
      pushByte(4);
      pushText(value);
    } else if (Array.isArray(value)) {
      pushByte(5);
      pushCount(value.length);
      for (let i: number = 0; i < value.length; ++i) walk(value[i]);
    } else if (ArrayBuffer.isView(value)) {
      // A typed array by its element type and its elements' bytes.
      pushByte(7);
      pushText(value.constructor.name);
      pushCount(value.byteLength);
      reserve(value.byteLength);
      bytes.set(
        new Uint8Array(value.buffer, value.byteOffset, value.byteLength),
        length,
      );
      length += value.byteLength;
    } else if (typeof value === "object") {
      const proto: unknown = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null)
        refuse(Object.prototype.toString.call(value));
      const keys: (string | symbol)[] = Reflect.ownKeys(value);
      pushByte(6);
      pushCount(keys.length);
      for (let i: number = 0; i < keys.length; ++i) {
        const key: string | symbol = keys[i]!;
        const field: PropertyDescriptor | undefined =
          Object.getOwnPropertyDescriptor(value, key);
        if (
          typeof key === "symbol" ||
          field === undefined ||
          !("value" in field)
        )
          refuse(`the accessor or symbol key ${String(key)}`);
        pushText(key);
        walk(field.value);
      }
    } else refuse(Object.prototype.toString.call(value));
  }

  walk(composition);
  return AutoMovieGeometryRandom.hashFnv1a64(bytes.subarray(0, length));
}
