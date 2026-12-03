import type { IAutoMovieResolvedBone } from "@automovie/interface";

interface IPreparedSegment {
  index: number;
  minimum(bone: IAutoMovieResolvedBone): number;
}

export type { IPreparedSegment as IPreparedHumanColliderSegmentMinimum };
