import type {
  IAutoMovieCompilerFilm,
  IAutoMoviePlaybackEvent,
  IAutoMovieProductionReader,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { listStagedPlays } from "./listStagedPlays";

/**
 * One staged event of the film as a cue that a capture finds by its id, or null
 * for an event that no staging holds.
 */
export function playedCue(
  event: IAutoMovieCompilerFilm.IEvent,
  reader: Pick<IAutoMovieProductionReader, "entryIndex" | "staging">,
  plays?: ReturnType<typeof listStagedPlays>,
): IAutoMoviePlaybackEvent | null {
  const { staged }: IAutoMovieCompilerFilm.IEvent = event;
  if (!staged) return null;
  const entry: number | undefined = reader.entryIndex(event.entryId);
  if (entry === undefined)
    throw new Error("Unknown event occurrence " + event.entryId);
  const staging: ReturnType<IAutoMovieProductionReader["staging"]> =
    plays?.read(event.entryId) ?? reader.staging(event.entryId);
  const known: IAutoMovieStagedMotion["bodies"] = staging.success
    ? staging.value.motion.bodies
    : [];
  return {
    id: event.id,
    kind: staged.kind,
    bodies: Array.from(staged.bodies).flatMap((body: number): string[] => {
      const id: string | undefined = known[body]?.id;
      return id === undefined ? [] : [id];
    }),
    point: staged.point,
    normal: staged.normal,
    impulse: staged.impulse,
    speed: staged.speed,
    entry,
    shot: event.shotId,
    shotTime: event.shotSecond,
    globalTime: event.productionSecond,
  };
}
