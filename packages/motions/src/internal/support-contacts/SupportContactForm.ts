import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportContactForm } from "./ISupportContactForm";

/**
 * A contact's form, then its form at a place.
 */
export type SupportContactForm = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => (aimed: IAutoMovieVector3 | null) => ISupportContactForm;
