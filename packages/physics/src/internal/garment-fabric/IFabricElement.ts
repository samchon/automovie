/** Shape gradients of corners one and two in the orthonormal yarn frame. */
export interface IFabricElement {
  readonly vertices: readonly [number, number, number];
  readonly area: number;

  /** Its area times what its plies multiply the cloth's stretching and its bending by. */
  readonly stretching: number;
  readonly folding: number;
  readonly warp: readonly [number, number];
  readonly weft: readonly [number, number];
}
