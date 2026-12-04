import type { IAutoMovieResolvedBones } from "@automovie/interface";

/** Read one performer's resolved display bones at a prepared replay step. */
export type HumanSoftBoundaryBoneReader = (
  person: string,
) => (k: number) => IAutoMovieResolvedBones;
