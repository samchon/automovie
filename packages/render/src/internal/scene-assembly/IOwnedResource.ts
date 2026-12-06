/**
 * One renderer resource an owner retires exactly once: a geometry, material,
 * texture, skeleton or render target. Disposal releases the GPU allocation the
 * renderer made for it; it does not certify physical driver retirement.
 */
export interface IOwnedResource {
  /** Release the resource's renderer allocation. */
  dispose(): void;
}
