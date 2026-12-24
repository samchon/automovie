import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmView,
  IAutoMovieProductionReader,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagingReport,
} from "@automovie/interface";

/**
 * Let plays of a retained edit show a staging. Each body has one link of its own id
 * and stands at x = its shot second. A body of `gone` does not exist. The motion covers
 * the 8 s of the shot, or is the given one, every body has the given values, and its report is empty but for the given
 * lists.
 */
export function stageTestProduction(
  production: IAutoMovieProductionReader,
  plays: Readonly<Record<string, {
    readonly bodies: readonly string[];
    readonly gone?: readonly string[];
    readonly values?: readonly number[];
    readonly motion?: Partial<IAutoMovieStagedMotion>;
    readonly report?: Partial<IAutoMovieStagingReport>;
  }>>,
): IAutoMovieProductionReader {
  function motionOf(entryId: string): IAutoMovieStagedMotion {
    return {
      staging: "yard", interval: { start: 0, end: 8 }, events: [],
      bodies: plays[entryId]!.bodies.map((id) => ({ id, rig: { links: [{ id }] } })),
      ...plays[entryId]!.motion,
    } as unknown as IAutoMovieStagedMotion;
  }
  function stage(entryId: string, view: IAutoMovieFilmView): IAutoMovieFilmView {
    const play = plays[entryId];
    if (!play) return view;
    const bodies: readonly IAutoMovieStagedSampleBody[] = play.bodies.map((id): IAutoMovieStagedSampleBody =>
      play.gone?.includes(id) ? { type: "absent" } : {
        type: "present", frames: Float64Array.of(view.shotSecond, 0, 0, 0, 0, 0, 1), values: Float64Array.from(play.values ?? []),
        velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
      });
    return {
      ...view,
      staged: { motion: motionOf(entryId), sample: { second: view.shotSecond, side: "right", bodies, relations: new Int32Array(0) } },
    };
  }
  const staged: Pick<IAutoMovieProductionReader, "staging" | "layer" | "frame"> = {
    staging: (entryId) => plays[entryId]
      ? { success: true, value: { motion: motionOf(entryId), report: {
          asked: [], statements: [], corrections: null, limits: [], pairs: [], comfort: null, rounds: [], ...plays[entryId]!.report,
        } } } as unknown as ReturnType<IAutoMovieProductionReader["staging"]>
      : production.staging(entryId),
    layer: (entryId, second) => {
      const read: ReturnType<IAutoMovieProductionReader["layer"]> = production.layer(entryId, second);
      return read.success ? { success: true, value: { ...read.value, view: stage(entryId, read.value.view) } } : read;
    },
    frame: (index) => {
      const read: ReturnType<IAutoMovieProductionReader["frame"]> = production.frame(index);
      if (!read.success || read.value.picture.type !== "play") return read;
      const picture: IAutoMovieFilmLayer = read.value.picture;
      return { success: true, value: { ...read.value, picture: { ...picture, view: stage(picture.entryId, picture.view) } } };
    },
  };
  // The edit, its clocks and its identity stay those of the retained reader.
  return Object.assign(Object.create(production) as IAutoMovieProductionReader, staged);
}
