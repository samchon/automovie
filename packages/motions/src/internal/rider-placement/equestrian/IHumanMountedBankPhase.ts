import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";

/**
 * A mounted clock's phase: the current figure and how far its transfer has
 * gone.
 */
export type IHumanMountedBankPhase = Pick<IAutoMovieMotionHumanMounted.IPhase, Phase2>;

/**
 * The alternatives of `Phase2`'s site.
 */
type Phase2 = "index" | "ratio";
