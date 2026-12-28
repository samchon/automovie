import type { IAutoMovieInspectionRequest } from "@automovie/interface";
import {
  AutoMovieRenderPass,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderPass,
} from "@automovie/render";

import { findInspectorPass } from "./findInspectorPass";
import { messageOfInspectorError } from "./messageOfInspectorError";

/**
 * Why a subject cannot be drawn in a pass with the settings an inspection gives
 * it, or null when it can.
 */
export function refuseInspectorPass(
  instance: Pick<IAutoMovieRenderDrawScene, "passes">,
  inspection: Pick<IAutoMovieInspectionRequest, "settings">,
  id: string,
  prepared?: ReadonlyMap<string, IAutoMovieRenderPass>,
): string | null {
  const pass: IAutoMovieRenderPass | undefined = findInspectorPass(
    instance,
    id,
    prepared,
  );
  if (pass === undefined) return `The subject has no pass "${id}".`;
  try {
    AutoMovieRenderPass.read(pass, inspection.settings[id]);
    return null;
  } catch (error: unknown) {
    return messageOfInspectorError(error);
  }
}
