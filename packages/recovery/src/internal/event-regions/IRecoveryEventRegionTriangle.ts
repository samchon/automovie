import type { IAutoMovieRecoveryEventRegion } from "../contracts";

/** One source triangle addressed by its event region. */
export type IRecoveryEventRegionTriangle = IAutoMovieRecoveryEventRegion.ISource["triangles"][number];
