import type {
  IAutoMovieControlRecord,
  IAutoMovieInspectionPass,
} from "@automovie/interface";

import { CONTROL_CONVENTIONS } from "./CONTROL_CONVENTIONS";
import type { IControlFacts } from "./IControlFacts";

/**
 * How a reader has to take the pixels of a control channel: the convention of
 * its built-in pass, or what the pass says of itself.
 */
export function controlConvention(
  pass: IAutoMovieInspectionPass,
  facts: IControlFacts,
): IAutoMovieControlRecord.IConvention {
  return (
    CONTROL_CONVENTIONS[pass.id]?.(facts) ?? {
      pass: pass.id,
      kind: "declared",
      description: pass.description,
      parameters: pass.parameters,
      values: facts.values,
    }
  );
}
