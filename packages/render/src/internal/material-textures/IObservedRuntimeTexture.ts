import type { IAutoMovieRenderTextureResidency } from "@automovie/interface";

/**
 * One runtime texture row as an observation returns it: it always carries the
 * current live-scope list, including an empty list.
 */
export type IObservedRuntimeTexture =
  IAutoMovieRenderTextureResidency.IRuntimeTexture & { residents: string[] };
