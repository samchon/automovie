import type { IProjection } from "../photo-runtime/face-fit/IProjection";

/** One synthetic face: the chords a front view shows and the same chords in space. */
export interface IFaceSample {
  projection: IProjection;
  lengths: Record<string, number>;
}
