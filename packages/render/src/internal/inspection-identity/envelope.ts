import type { IAutoMovieRenderSelectPlacedChecksRule } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksRule";
import type { IEnvelope } from "./IEnvelope";

/** The observer envelope of a rule. */
export function envelope({
  key,
  required,
  paths,
}: IAutoMovieRenderSelectPlacedChecksRule): IEnvelope {
  return { key, required, ...(paths === undefined ? {} : { paths }) };
}
