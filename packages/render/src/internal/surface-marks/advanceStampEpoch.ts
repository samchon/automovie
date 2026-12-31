/**
 * Advance a `Uint32Array` epoch stamp without overflowing 32-bit storage.
 *
 * When `stamp` reaches `0xffffffff`, both stamp buffers reset to `0` together
 * and the returned epoch restarts at `1` so no stale mark can alias a new pass.
 */
export function advanceStampEpoch(
  stamp: number,
  first: Uint32Array,
  second: Uint32Array,
): number {
  if (stamp >= 0xffffffff) {
    first.fill(0);
    second.fill(0);
    return 1;
  }
  return stamp + 1;
}
