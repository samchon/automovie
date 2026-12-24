import type { IAutoMovieExportSource } from "@automovie/interface";

/**
 * Lend one generation to an export, in metres with +Y up.
 *
 * What the caller leaves out is empty. The caller states a changed part and
 * nothing else, so a new field of the generation needs one edit here.
 */
export function exportSource(
  generation: Pick<IAutoMovieExportSource.IGeneration, "revision"> & Partial<IAutoMovieExportSource.IGeneration>,
): IAutoMovieExportSource {
  return {
    acquire: (): IAutoMovieExportSource.IGeneration => ({
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 0,
      models: [],
      scenes: [],
      clips: [],
      production: null,
      resources: [],
      outcomes: [],
      release(): void {},
      ...generation,
    }),
  };
}
