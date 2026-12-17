import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The joints a standing side bend bends: the lumbar and thoracic joints that
 * `AutoMovieMotionHumanTrunk.lean`'s `spine` share moves (`trunk.share.lumbar`,
 * `trunk.share.thoracic`; the cervical share is 0).
 */
export const SPINE: readonly AutoMovieHumanoidBone[] = ["spine", "chest"];
