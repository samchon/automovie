export interface IFaceModel {
  readonly mean: readonly number[];
  readonly scale: readonly number[];
  readonly intercept: readonly number[];
  readonly weights: readonly (readonly number[])[];
  readonly maximum: readonly number[];
  readonly enabled: readonly boolean[];
}
