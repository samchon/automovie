export interface IFabricSide {
  readonly opposite: number;
  readonly length: number;
  /** Unit chart tangent and chart coordinates of the opposite point in that basis. */
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly height: number;

  /** Metres of the height of the neighbour that are held and so do not bend with this triangle. None without a number. */
  readonly held?: number;
  neighbor?: IFabricSide;
  bend?: number;
}
