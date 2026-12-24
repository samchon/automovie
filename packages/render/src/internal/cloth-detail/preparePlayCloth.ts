import { AutoMovieFilmGarmentDetailOperations } from "@automovie/film";
import type {
  IAutoMovieGarmentDetail,
  IAutoMovieProductionReader,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { garmentCapture } from "../soft-surface/garmentCapture";
import type { IFilmClothProps } from "./IFilmClothProps";
import { measureClothActor } from "./measureClothActor";
import { readClothCamera } from "./readClothCamera";

/** One wearer of the play with the readers of the levels shown so far. */
interface IDressed {
  readonly wearer: IAutoMovieRenderFilmProduction.IWearer;
  /** The largest drift among the levels. */
  readonly drift: number;
  readonly opened: Map<number, ReturnType<typeof garmentCapture>>;
}

/**
 * Prepare the garments of one play, each wearer at the level its second takes.
 *
 * A choice depends on the ones before it. Each is made once, on a clock that
 * starts with the play and does not know the delivery's frame rate, when a
 * second at or after it is first shown. A choice reads only the camera and the
 * positions of the full cloth. Any other second looks its choice up and reads
 * the chosen surfaces.
 */
export function preparePlayCloth(
  props: IFilmClothProps,
  entry: IAutoMovieSequenceDisplay.ISpan,
): (seconds: number) => readonly IAutoMovieRenderSoftPropFrame[] {
  const { production, garments, crop, height } = props;
  const { entryId, activeStart, activeEnd } = entry;
  const { interval } = garments;
  if (!(interval > 0))
    throw new Error(`The garment levels need a positive interval between choices, not ${interval}`);
  if (interval > garments.detail.lookahead)
    throw new Error(
      `The garment levels look ${garments.detail.lookahead} s ahead, which does not reach the next choice after ${interval} s`,
    );
  const levels: Record<string, readonly IAutoMovieGarmentDetail.ILevel[]> = {};
  const dressed: IDressed[] = garments.wearers(entryId).map((wearer): IDressed => {
    if (wearer.levels.length === 0 || Object.hasOwn(levels, wearer.actor))
      throw new Error(`Wearer "${wearer.actor}" of play "${entryId}" needs one entry with at least one garment level`);
    levels[wearer.actor] = wearer.levels.map(({ id, drift }) => ({ id, drift }));
    return { wearer, drift: Math.max(...wearer.levels.map(({ drift }): number => drift)), opened: new Map() };
  });

  function filmSecond(seconds: number): number {
    const clock: ReturnType<IAutoMovieProductionReader["layerClock"]> = production.layerClock(entryId, seconds);
    if (!clock.success)
      throw new Error(`Play "${entryId}" has no clock at ${seconds} s: ${clock.errors[0]!.reason}`, { cause: clock.errors });
    return clock.value.filmSecond;
  }
  function camera(seconds: number): IAutoMovieGarmentDetail.ICamera {
    const placed: ReturnType<IAutoMovieProductionReader["layerCamera"]> = production.layerCamera(entryId, seconds);
    if (!placed.success)
      throw new Error(`Play "${entryId}" has no camera at ${seconds} s: ${placed.errors[0]!.reason}`, { cause: placed.errors });
    return readClothCamera(placed.value, crop, height);
  }

  const plan: ReturnType<typeof AutoMovieFilmGarmentDetailOperations.prepare> =
    AutoMovieFilmGarmentDetailOperations.prepare({ ...garments.detail, levels });
  /** Level index of each wearer at each choice. */
  const chosen: number[][] = [];
  const last: number = Math.floor((activeEnd - activeStart) / interval);
  let previous: IAutoMovieGarmentDetail.IState | null = null;
  function choose(): void {
    const step: number = chosen.length;
    const seconds: number = activeStart + step * interval;
    const second: number = filmSecond(seconds);
    const { state }: IAutoMovieGarmentDetail.IPlan = plan({
      camera: camera(seconds),
      actors: dressed.flatMap(({ wearer, drift }): IAutoMovieGarmentDetail.IActor[] => {
        const actor: IAutoMovieGarmentDetail.IActor | null =
          measureClothActor(wearer, wearer.positions(second), drift);
        return actor === null ? [] : [actor];
      }),
      previous,
      elapsed: step === 0 ? 0 : interval,
    });
    chosen.push(dressed.map(({ wearer }): number => state.actors[wearer.actor]?.level ?? 0));
    previous = state;
  }

  /** The two latest readings, because a check of the motion goes back one frame and returns. */
  let latest: { readonly seconds: number; readonly frames: readonly IAutoMovieRenderSoftPropFrame[] }[] = [];
  return (seconds: number): readonly IAutoMovieRenderSoftPropFrame[] => {
    const known: (typeof latest)[number] | undefined = latest.find((one): boolean => one.seconds === seconds);
    if (known !== undefined) return known.frames;
    const frames: readonly IAutoMovieRenderSoftPropFrame[] = read(seconds);
    latest = [{ seconds, frames }, ...latest.slice(0, 1)];
    return frames;
  };

  function read(seconds: number): readonly IAutoMovieRenderSoftPropFrame[] {
    const step: number = Math.min(last, Math.max(0, Math.floor((seconds - activeStart) / interval)));
    while (chosen.length <= step) choose();
    const second: number = filmSecond(seconds);
    return dressed.flatMap(({ wearer, opened }, i): readonly IAutoMovieRenderSoftPropFrame[] => {
      const level: number = chosen[step]![i]!;
      let surfaces: ReturnType<typeof garmentCapture> | undefined = opened.get(level);
      if (surfaces === undefined) {
        surfaces = garmentCapture(wearer.levels[level]!.layers());
        opened.set(level, surfaces);
      }
      return surfaces(second);
    });
  }
}
