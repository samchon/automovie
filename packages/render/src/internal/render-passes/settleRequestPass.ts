import type {
  IAutoMovieInspectionPass,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { findRenderPass } from "./findRenderPass";
import { readPassSettings } from "./readPassSettings";

/**
 * The pass a request draws in, with a value for each of its parameters.
 *
 * @throws When the subject has no such pass, or a setting is not one the pass
 *   can draw with.
 */
export function settleRequestPass(
  request: Pick<IAutoMovieInspectionRequest, "shade" | "settings">,
  own?: readonly IAutoMovieRenderPass[],
): ISettledPass {
  const pass: IAutoMovieRenderPass = findRenderPass(request.shade, own);
  const values: IAutoMovieInspectionPass.IValues = readPassSettings(
    pass,
    request.settings[pass.id],
  );
  pass.admit?.(values);
  return { pass, values };
}

interface ISettledPass {
  /** The pass. */
  readonly pass: IAutoMovieRenderPass;

  /** A value for each of its parameters. */
  readonly values: IAutoMovieInspectionPass.IValues;
}
