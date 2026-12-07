import type { IAutoMovieVector3 } from "@automovie/interface";

import type { SupportContactForm } from "./SupportContactForm";

/**
 * A form and where its contact is placed on a key, null for an unnamed place.
 */
export interface IPlacedForm {
  at: IAutoMovieVector3 | null;
  form: ReturnType<SupportContactForm>;
}
