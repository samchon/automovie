import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { SupportContactForm } from "./SupportContactForm";

/**
 * A stance's contact and its form.
 */
export interface IForm {
  contact: ISupportContactPlaced;
  form: ReturnType<SupportContactForm>;
}
