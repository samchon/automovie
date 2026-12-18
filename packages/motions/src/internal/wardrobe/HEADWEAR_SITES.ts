import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanDress,
} from "@automovie/interface";

/** Where each item is worn: a hat on the crown, glasses on the nose bridge. */
export const HEADWEAR_SITES: Readonly<
  Record<IAutoMovieMotionHumanDress.Item, IAutoMovieMotionFrameTargetSite>
> = {
  hat: { type: "site", site: "crown" },
  glasses: { type: "site", site: "noseBridge" },
};
