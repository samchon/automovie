import type { IAutoMovieGarmentSlice, IAutoMovieMark } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { statelessMotion } from "../compiler-services/statelessMotion";
import { markGarmentSlice } from "../inspection-identity/markGarmentSlice";
import { prepareSliceMeshes } from "./prepareSliceMeshes";
import { readSliceSurface } from "./readSliceSurface";

/**
 * Add a film's declared outfit cuts to its other marks. A cut is taken from the
 * scene as last placed, and only when one of its kinds is asked for. The cuts of
 * one second share the surface of each path pattern.
 */
export function prepareSliceMarks(
  production: Pick<IAutoMovieRenderFilmProduction, "scene" | "slices">,
  others: NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]>,
): NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> {
  const { scene, slices } = production;
  if (slices === undefined) return others;
  const meshes: ReturnType<typeof prepareSliceMeshes> = prepareSliceMeshes(
    scene,
    new Set(slices.flatMap(({ layers }) => layers.map(({ pattern }): string => pattern))),
  );
  return (asks, report) => {
    const read: ReturnType<typeof others> = others(asks, report);
    const asked: readonly IAutoMovieRenderFilmProduction.ISlice[] = slices.filter(({ layers }) =>
      asks("slice-crossing") || layers.some(({ layer }) => asks(`slice/${layer}`)));
    if (asked.length === 0) return read;
    const patterns: ReadonlySet<string> =
      new Set(asked.flatMap(({ layers }) => layers.map(({ pattern }): string => pattern)));
    return (seconds: number): readonly IAutoMovieMark[] => {
      scene.updateMatrixWorld();
      const selected: ReturnType<typeof meshes> = meshes();
      const surfaces: Map<string, ReturnType<typeof readSliceSurface>> = new Map();
      for (const pattern of patterns) surfaces.set(pattern, readSliceSurface(selected.get(pattern)!));
      return [
        ...read(seconds),
        ...asked.flatMap(({ path, height, layers }) => markGarmentSlice({
          path,
          slice: statelessMotion().physics.sliceGarments({
            height,
            layers: layers.map(({ layer, pattern }): IAutoMovieGarmentSlice.ISurface => {
              const surface: ReturnType<typeof readSliceSurface> = surfaces.get(pattern)!;
              if (surface.indices.length === 0)
                throw new Error(`The slice layer "${layer}" selects no drawn mesh by "${pattern}"`);
              return { layer, ...surface };
            }),
          }),
        })),
      ];
    };
  };
}
