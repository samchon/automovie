import type { IAutoMovieInspectionPass } from "@automovie/interface";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { listRenderPasses } from "./listRenderPasses";

/** Every pass of a subject as data that a page can send. */
export function describeRenderPasses(
  own?: readonly IAutoMovieRenderPass[],
): IAutoMovieInspectionPass[] {
  return listRenderPasses(own).map(
    (pass: IAutoMovieRenderPass): IAutoMovieInspectionPass => ({
      id: pass.id,
      label: pass.label,
      description: pass.description,
      colors: pass.recolor !== undefined,
      ...(pass.transparent === undefined
        ? {}
        : { transparent: pass.transparent }),
      ...(pass.binds === undefined ? {} : { binds: true }),
      parameters: pass.parameters,
    }),
  );
}
