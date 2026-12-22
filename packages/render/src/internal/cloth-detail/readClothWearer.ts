import type { IAutoMovieGarmentLayer, IAutoMoviePerformanceReader } from "@automovie/interface";

import type { AutoMovieRenderGarment } from "../../film/AutoMovieRenderGarment";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/** Read a wearer's garments from the performance solved at each level. */
export function readClothWearer(
  { actor, priority, garments, levels }: AutoMovieRenderGarment.IWearerProps,
): IAutoMovieRenderFilmProduction.IWearer {
  const [full] = levels;
  if (full === undefined) throw new Error(`Wearer "${actor}" needs the level of the full cloth`);
  return {
    actor,
    ...(priority === undefined ? {} : { priority }),
    positions: (filmSecond: number): (readonly number[])[] => {
      const reader: IAutoMoviePerformanceReader = full.performance();
      return garments.map(({ subject }): readonly number[] => {
        const cloth: ReturnType<IAutoMoviePerformanceReader["soft"]> = reader.soft(subject, { filmSecond });
        if (!cloth.success)
          throw new Error(
            `Garment "${subject}" of "${actor}" has no cloth at ${filmSecond} s: ${cloth.errors[0]!.reason}`,
            { cause: cloth.errors },
          );
        return cloth.value;
      });
    },
    levels: levels.map(({ id, drift, performance }) => ({
      id,
      drift,
      layers: (): IAutoMovieGarmentLayer[] => {
        const reader: IAutoMoviePerformanceReader = performance();
        return garments.map(({ subject, item, cut, finish }): IAutoMovieGarmentLayer => {
          const history: ReturnType<IAutoMoviePerformanceReader["garment"]> =
            reader.garment({ subject, item, cut, material: finish.id });
          if (!history.success)
            throw new Error(
              `Garment "${subject}" of "${actor}" has no cloth at level "${id}": ${history.errors[0]!.reason}`,
              { cause: history.errors },
            );
          return { history: history.value, finish };
        });
      },
    })),
  };
}
