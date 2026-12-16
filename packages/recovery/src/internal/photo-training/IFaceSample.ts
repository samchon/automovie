import type { IProjection } from "../photo-runtime/face-fit/faceProjection";

export interface IFaceSample {
  projection: IProjection;
  lengths: number[];
}
