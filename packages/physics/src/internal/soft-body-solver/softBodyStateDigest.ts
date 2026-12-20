import type { IAutoMovieSoftBodyState } from "@automovie/interface";

import { hashFnv1a32Float64 } from "../counter-random/hashFnv1a32Float64";

/**
 * Produce a deterministic 32-bit FNV-1a diagnostic of selected numeric cloth
 * fields encoded as little-endian float64 bytes. Equal digests are not proof
 * of equal states: collisions exist and domain/time metadata is omitted.
 */
export function softBodyStateDigest(state: IAutoMovieSoftBodyState): string {
  return hashFnv1a32Float64([
    [state.step],
    state.positions,
    state.velocities,
    [state.maxSpeed, state.maxStrain, state.contacts],
  ]);
}
