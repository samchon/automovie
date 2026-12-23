/** One control a silhouette model estimates, with the range its body accepts. */
export interface IPhotoControl {
  readonly name: string;
  readonly minimum: number;
  readonly maximum: number;
}
