/**
 * Fold numbers into a 32-bit FNV-1a digest of their little-endian binary64
 * bytes, as eight lowercase hex digits.
 *
 * The groups are read in order and each value is folded as it is read, so the
 * work keeps no per-value history. Equal digests are not proof of equal
 * inputs, because collisions exist.
 *
 * @param groups The sequences of numbers to fold, in order.
 * @returns The unsigned 32-bit hash as eight hex digits.
 */
export function hashFnv1a32Float64(
  groups: readonly Iterable<number>[],
): string {
  const view: DataView = new DataView(new ArrayBuffer(8));
  let hash: number = 0x811c9dc5;
  for (const group of groups)
    for (const value of group) {
      view.setFloat64(0, value, true);
      for (let byte: number = 0; byte < 8; ++byte) {
        hash = (hash ^ view.getUint8(byte)) >>> 0;
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
    }
  return hash.toString(16).padStart(8, "0");
}
