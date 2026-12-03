/** Allocate the twelve zero bytes required by one FLOAT VEC3 position. */
export function basePayload(): Buffer {
  return Buffer.alloc(12);
}
