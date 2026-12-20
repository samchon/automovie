/** Each signed angle contributes to all three components of the symmetric curvature tensor. */
export interface IFabricCurvature {
  readonly bend: number;
  readonly xx: number;
  readonly xy: number;
  readonly yy: number;
}
