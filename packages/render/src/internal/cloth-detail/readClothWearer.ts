import type {
  IAutoMovieGarmentLayer,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { AutoMovieRenderGarment } from "../../film/AutoMovieRenderGarment";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/** Read a wearer's garments from the performance solved at each level. */
export function readClothWearer(
  { actor, priority, garments, levels }: AutoMovieRenderGarment.IWearerProps,
): IAutoMovieRenderFilmProduction.IWearer {
  const [full] = levels;
  return {
    actor,
    ...(priority === undefined ? {} : { priority }),
    positions: (filmSecond, tell): (readonly number[])[] => {
      if (full === undefined) return [];
      const reader: IAutoMoviePerformanceReader = full.performance();
      return garments.flatMap(({ subject }): (readonly number[])[] => {
        const cloth: ReturnType<IAutoMoviePerformanceReader["soft"]> = reader.soft(subject, { filmSecond });
        if (cloth.success) return [cloth.value];
        tell?.(subject, `it has no cloth at ${filmSecond} s: ${cloth.errors[0]!.reason}`);
        return [];
      });
    },
    levels: levels.map(({ id, drift, performance }) => ({
      id,
      drift,
      layers: (tell): IAutoMovieGarmentLayer[] => {
        const reader: IAutoMoviePerformanceReader = performance();
        return garments.flatMap((
          { subject, item, cut, finish },
        ): IAutoMovieGarmentLayer[] => {
          const history: ReturnType<IAutoMoviePerformanceReader["garment"]> =
            reader.garment({ subject, item, cut, material: finish.id });
          if (history.success) return [{ history: history.value, finish }];
          tell?.(subject, `it has no cloth at the level "${id}": ${history.errors[0]!.reason}`);
          return [];
        });
      },
    })),
  };
}
