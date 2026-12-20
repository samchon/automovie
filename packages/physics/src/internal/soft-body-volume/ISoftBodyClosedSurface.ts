/** Triangle offsets and lattice dimensions for a prepared closed soft surface. */
export interface ISoftBodyClosedSurface {
  particles: number;
  columns: number;
  rows: number;
  faces: readonly (readonly [number, number, number])[];
}
