import { AutoMovieFilmSurfaceDetailOperations } from "@automovie/film";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieProductionReader,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSequenceDisplay,
  IAutoMovieSubjectBox,
  IAutoMovieSurfaceDetail,
} from "@automovie/interface";

import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import type { IFilmSurfacesProps } from "./IFilmSurfacesProps";
import type { ISurfaceFrames } from "./ISurfaceFrames";
import { readDetailCamera } from "./readDetailCamera";

/**
 * Prepare the surfaces of one play, each at the level its second takes.
 *
 * A choice depends on the ones before it. Each is made once, on a clock that
 * starts with the play and does not know the delivery's frame rate, when a
 * second at or after it is first shown. A choice reads only the camera and the
 * boxes of the finest surfaces. Any other second looks its choice up and reads
 * the chosen surfaces.
 *
 * What cannot be read is left out and named: a source without a level, a surface
 * without a shape, or a choice without its camera, which takes the finest level.
 */
export function preparePlaySurfaces(
  props: IFilmSurfacesProps,
  entry: IAutoMovieSequenceDisplay.ISpan,
): (seconds: number) => ISurfaceFrames {
  const { production, surfaces, crop, height } = props;
  const { entryId, activeStart, activeEnd } = entry;
  /** What holds for the whole play, by kind and surface. */
  const lasting: Map<string, IDrawFault> = new Map();
  let lastingValues: readonly IDrawFault[] = NO_FAULTS;
  function tell(fault: IDrawFault): void {
    const key: string = `${fault.code}\0${fault.about ?? ""}`;
    lasting.set(key, fault);
    lastingValues = [...lasting.values()];
  }
  const { lookahead } = surfaces.detail;
  const interval: number = surfaces.interval > 0
    ? Math.min(surfaces.interval, lookahead)
    : lookahead;
  if (interval !== surfaces.interval) tell({
    code: "surface-interval",
    message: `The levels of the surfaces are chosen every ${interval} s and not ${surfaces.interval} s, which has to be more than 0 and at most the lookahead of ${lookahead} s.`,
    category: "warning",
  });
  const shown: Map<string, IShown> = new Map();
  for (const source of surfaces.sources(entryId)) {
    const { id, levels }: IAutoMovieRenderSurfaces.ISource = source;
    if (levels.length === 0 || shown.has(id)) tell({
      code: "surface-undrawn", about: id,
      message: levels.length === 0
        ? `"${id}" is not drawn in the play "${entryId}", because it has no level.`
        : `Of two surfaces with the name "${id}" in the play "${entryId}" the first one is drawn.`,
    });
    else shown.set(id, {
      source,
      drift: Math.max(...levels.map(({ drift }): number => drift)),
      opened: new Map(),
    });
  }
  if (shown.size === 0)
    return (): ISurfaceFrames => ({ frames: [], faults: lastingValues });
  const shownList: readonly IShown[] = [...shown.values()];

  /** Level index of each source at each choice, zero where nothing else is said. */
  const chosen: IAutoMovieSurfaceDetail.IState["items"][] = [];
  const last: number = interval > 0
    ? Math.floor((activeEnd - activeStart) / interval)
    : 0;
  let previous: IAutoMovieSurfaceDetail.IState | null = null;
  function choose(): void {
    const seconds: number = activeStart + chosen.length * interval;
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
        code: "surface-level",
        about: entryId,
        category: "warning",
        message: `The finest surfaces are drawn in the play "${entryId}" from ${seconds} s to the next choice of a level: ${[...(clock.success ? [] : clock.errors), ...(placed.success ? [] : placed.errors)][0]!.reason}`,
      });
      chosen.push({});
      previous = null;
      return;
    }
    const second: number = clock.value.filmSecond;
    const items: IAutoMovieSurfaceDetail.IItem[] = [];
    for (let i: number = 0; i < shownList.length; ++i) {
      const { source: { id, levels, bounds }, drift }: IShown = shownList[i]!;
      const box: IAutoMovieSubjectBox | null = bounds(second, tell);
      if (box !== null) items.push({ id, levels, sphere: enclose(box, drift) });
    }
    const { state }: IAutoMovieSurfaceDetail.IPlan = AutoMovieFilmSurfaceDetailOperations.plan(
      surfaces.detail,
      {
        camera: readDetailCamera(placed.value, crop, height),
        items,
        previous,
        elapsed: previous === null ? 0 : interval,
      },
    );
    chosen.push(state.items);
    previous = state;
  }

  /** The two latest readings, because a check of the motion goes back one frame and returns. */
  let prev0: { readonly seconds: number; readonly drawn: ISurfaceFrames } | undefined;
  let prev1: { readonly seconds: number; readonly drawn: ISurfaceFrames } | undefined;
  return (seconds: number): ISurfaceFrames => {
    if (prev0 !== undefined && prev0.seconds === seconds) return prev0.drawn;
    if (prev1 !== undefined && prev1.seconds === seconds) return prev1.drawn;
    const drawn: ISurfaceFrames = read(seconds);
    prev1 = prev0;
    prev0 = { seconds, drawn };
    return drawn;
  };

  function read(seconds: number): ISurfaceFrames {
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
      faults: [...lastingValues, {
        code: "surface-undrawn", about: entryId,
        message: `The surfaces of the play "${entryId}" are not drawn at ${seconds} s: ${clock.errors[0]!.reason}`,
      }],
    };
    const frames: IAutoMovieRenderSoftPropFrame[] = [];
    const faults: IDrawFault[] = [];
    const stepChosen: IAutoMovieSurfaceDetail.IState["items"] = chosen[step]!;
    for (let i: number = 0; i < shownList.length; ++i) {
      const { source, opened }: IShown = shownList[i]!;
      const level: number = stepChosen[source.id]?.level ?? 0;
      let surface: IAutoMovieRenderSurfaces.IRead | undefined = opened.get(
        level,
      );
      if (surface === undefined) {
        surface = source.levels[level]!.open(tell);
        opened.set(level, surface);
      }
      frames.push(
        ...surface(clock.value.filmSecond, (fault): void => void faults.push(fault)),
      );
    }
    return {
      frames,
      faults: faults.length === 0
        ? lastingValues
        : [...lastingValues, ...faults],
    };
  }
}

const NO_FAULTS: readonly IDrawFault[] = [];

/** One source of the play with the readers of the levels shown so far. */
interface IShown {
  readonly source: IAutoMovieRenderSurfaces.ISource;
  /** The largest drift among the levels. */
  readonly drift: number;
  readonly opened: Map<number, IAutoMovieRenderSurfaces.IRead>;
}

/**
 * The sphere around a box, grown by how far a level may lie from the finest one, so
 * that it holds the surface at every level.
 */
function enclose(
  { min, max }: IAutoMovieSubjectBox,
  drift: number,
): IAutoMovieSurfaceDetail.IItem["sphere"] {
  return {
    center: {
      x: (min.x + max.x) / 2,
      y: (min.y + max.y) / 2,
      z: (min.z + max.z) / 2,
    },
    radius: AutoMovieGeometryMath.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2 + drift,
  };
}
