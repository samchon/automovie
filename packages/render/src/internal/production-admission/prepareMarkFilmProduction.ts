import type { IAutoMovieMark } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IFilmBodies } from "../production-scheduling/IFilmBodies";

/**
 * Bind the film's mark readers to the kinds a consumer needs.
 *
 * The film's own reader can discover any kind, so it is always asked. The bodies of a
 * staged play are read only for the kinds that are asked for. Both describe the last
 * placement.
 */
export function prepareMarkFilmProduction(
  production: Pick<IAutoMovieRenderFilmProduction, "scene" | "camera" | "marks">,
  bodies?: Pick<IFilmBodies, "marks">,
): NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> {
  return (asks, report) => {
    const staged: ReturnType<IFilmBodies["marks"]> | undefined = bodies?.marks(
      asks,
      report,
    );
    return (seconds): IAutoMovieMark[] => [
      ...(production.marks?.(seconds) ?? []),
      ...(staged?.(production.scene, production.camera) ?? []),
    ];
  };
}
