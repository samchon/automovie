import type { IAutoMovieRecoveryEventRegion } from "../contracts";

/** One ordered endpoint or junction of the event region. */
export type IRecoveryEventRegionNode = IAutoMovieRecoveryEventRegion.IResult["nodes"][number];
