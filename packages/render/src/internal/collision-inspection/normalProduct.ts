/**
 * Whether a product of two factors stayed a normal number, so its error bound
 * holds.
 */
export function normalProduct(product: number, a: number, b: number): boolean {
  return a === 0 || b === 0 || Math.abs(product) >= 2 ** -1022;
}
