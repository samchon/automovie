import { AutoMovieFilmGarmentDetailOperations } from "@automovie/film";
import type {
  IAutoMovieGarmentDetail,
  IAutoMovieProductionReader,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import type { IClothFrames } from "../soft-surface/IClothFrames";
import { garmentCapture } from "../soft-surface/garmentCapture";
import type { IFilmClothProps } from "./IFilmClothProps";
import { measureClothActor } from "./measureClothActor";
import { readClothCamera } from "./readClothCamera";

/**
 * Prepare the garments of one play, each wearer at the level its second takes.
 *
 * A choice depends on the ones before it. Each is made once, on a clock that
 * starts with the play and does not know the delivery's frame rate, when a
 * second at or after it is first shown. A choice reads only the camera and the
 * positions of the full cloth. Any other second looks its choice up and reads
 * the chosen surfaces.
 *
 * What cannot be read is left out and named: a garment without cloth, a wearer
 * without a level, or a choice without its camera, which takes the full cloth.
 */
export function preparePlayCloth(
  props: IFilmClothProps,
  entry: IAutoMovieSequenceDisplay.ISpan,
): (seconds: number) => IClothFrames {
  const { production, garments, crop, height } = props;
  const { entryId, activeStart, activeEnd } = entry;
  /** What holds for the whole play, by kind and garment. */
  const lasting: Map<string, IDrawFault> = new Map();
  function tell(fault: IDrawFault): void {
    lasting.set(JSON.stringify([fault.code, fault.about]), fault);
  }
  const { lookahead } = garments.detail;
  const interval: number = garments.interval > 0
    ? Math.min(garments.interval, lookahead)
    : lookahead;
  if (interval !== garments.interval) tell({
    code: "garment-interval",
    message: `The levels of the garments are chosen every ${interval} s and not ${garments.interval} s, which has to be more than 0 and at most the lookahead of ${lookahead} s.`,
    category: "warning",
  });
  const levels: Record<string, readonly IAutoMovieGarmentDetail.ILevel[]> = {};
  const dressed: IDressed[] = garments.wearers(entryId).flatMap((
    wearer,
  ): IDressed[] => {
    if (wearer.levels.length === 0 || Object.hasOwn(levels, wearer.actor)) {
      tell({
        code: "garment-undrawn", about: wearer.actor,
        message: wearer.levels.length === 0
          ? `The garments of "${wearer.actor}" are not drawn in the play "${entryId}", because they have no level.`
          : `Of two entries for the garments of "${wearer.actor}" in the play "${entryId}" the first one is drawn.`,
      });
      return [];
    }
    levels[wearer.actor] = wearer.levels.map(({ id, drift }) => ({ id, drift }));
    return [{ wearer, drift: Math.max(...wearer.levels.map((
      { drift },
    ): number => drift)), opened: new Map() }];
  });
  if (dressed.length === 0)
    return (): IClothFrames => ({ frames: [], faults: [...lasting.values()] });

  const plan: ReturnType<typeof AutoMovieFilmGarmentDetailOperations.prepare> =
    AutoMovieFilmGarmentDetailOperations.prepare({
      ...garments.detail,
      levels,
    });
  /** Level index of each wearer at each choice. */
  const chosen: number[][] = [];
  const last: number = interval > 0
    ? Math.floor((activeEnd - activeStart) / interval)
    : 0;
  let previous: IAutoMovieGarmentDetail.IState | null = null;
  function choose(): void {
    const step: number = chosen.length;
    const seconds: number = activeStart + step * interval;
    const clock: ReturnType<IAutoMovieProductionReader["layerClock"]> = production.layerClock(
      entryId,
      seconds,
    );
    const placed: ReturnType<IAutoMovieProductionReader["layerCamera"]> = production.layerCamera(
      entryId,
      seconds,
    );
    if (!clock.success || !placed.success) {
      tell({
        code: "garment-level",
        about: entryId,
        category: "warning",
        message: `The full cloth is drawn in the play "${entryId}" from ${seconds} s to the next choice of a level: ${[...(clock.success ? [] : clock.errors), ...(placed.success ? [] : placed.errors)][0]!.reason}`,
      });
      chosen.push(dressed.map((): number => 0));
      previous = null;
      return;
    }
    const second: number = clock.value.filmSecond;
    const { state }: IAutoMovieGarmentDetail.IPlan = plan({
      camera: readClothCamera(placed.value, crop, height),
      actors: dressed.flatMap((
        { wearer, drift },
      ): IAutoMovieGarmentDetail.IActor[] => {
        const actor: IAutoMovieGarmentDetail.IActor | null = measureClothActor(
          wearer,
          wearer.positions(second, (garment, reason): void => tell({
            code: "garment-level", about: garment, category: "warning",
            message: `The level of what "${wearer.actor}" has on is chosen without "${garment}", because ${reason}`,
          })),
          drift,
        );
        return actor === null ? [] : [actor];
      }),
      previous,
      elapsed: step === 0 || previous === null ? 0 : interval,
    });
    chosen.push(
      dressed.map(
        ({ wearer }): number => state.actors[wearer.actor]?.level ?? 0,
      ),
    );
    previous = state;
  }

  /** The two latest readings, because a check of the motion goes back one frame and returns. */
  let latest: { readonly seconds: number; readonly drawn: IClothFrames }[] = [];
  return (seconds: number): IClothFrames => {
    const known: (typeof latest)[number] | undefined = latest.find(
      (one): boolean => one.seconds === seconds,
    );
    if (known !== undefined) return known.drawn;
    const drawn: IClothFrames = read(seconds);
    latest = [{ seconds, drawn }, ...latest.slice(0, 1)];
    return drawn;
  };

  function read(seconds: number): IClothFrames {
    const step: number = interval > 0
      ? Math.min(
          last,
          Math.max(0, Math.floor((seconds - activeStart) / interval)),
        )
      : 0;
    while (chosen.length <= step) choose();
    const clock: ReturnType<IAutoMovieProductionReader["layerClock"]> = production.layerClock(
      entryId,
      seconds,
    );
    if (!clock.success) return {
      frames: [],
      faults: [...lasting.values(), {
        code: "garment-undrawn", about: entryId,
        message: `The garments of the play "${entryId}" are not drawn at ${seconds} s: ${clock.errors[0]!.reason}`,
      }],
    };
    const frames: IAutoMovieRenderSoftPropFrame[] = [];
    const faults: IDrawFault[] = [];
    for (const [i, { wearer, opened }] of dressed.entries()) {
      const level: number = chosen[step]![i]!;
      let surfaces: ReturnType<typeof garmentCapture> | undefined = opened.get(
        level,
      );
      if (surfaces === undefined) {
        surfaces = garmentCapture(wearer.levels[level]!.layers((
          garment,
          reason,
        ): void => tell({
          code: "garment-undrawn", about: garment,
          message: `The garment "${garment}" of "${wearer.actor}" is not drawn, because ${reason}`,
        })));
        opened.set(level, surfaces);
      }
      const worn: IClothFrames = surfaces(clock.value.filmSecond);
      frames.push(...worn.frames);
      faults.push(...worn.faults);
    }
    return { frames, faults: [...lasting.values(), ...faults] };
  }
}

/** One wearer of the play with the readers of the levels shown so far. */
interface IDressed {
  readonly wearer: IAutoMovieRenderFilmProduction.IWearer;
  /** The largest drift among the levels. */
  readonly drift: number;
  readonly opened: Map<number, ReturnType<typeof garmentCapture>>;
}
