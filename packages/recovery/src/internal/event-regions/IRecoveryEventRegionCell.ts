import type { IAutoMovieRecoveryEventRegion } from "../contracts";

/** One owned cell of a recovered event region. */
export type IRecoveryEventRegionCell = IAutoMovieRecoveryEventRegion.IResult["cells"][number];
