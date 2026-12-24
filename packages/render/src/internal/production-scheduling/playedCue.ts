import type {
  IAutoMovieCompilerFilm,
  IAutoMoviePlaybackEvent,
  IAutoMovieProductionReader,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One event of the film as a cue that a capture finds by its id, or null for an
 * event without a contact.
 *
 * @todo A cue has only the kinds of the performance. Once it can hold an event of a
 *   staging as it is, begins, ends, instants and changes are cues too. Until then they
 *   are among the events of the film only.
 */
export function playedCue(
  event: IAutoMovieCompilerFilm.IEvent,
  reader: Pick<IAutoMovieProductionReader, "entryIndex" | "staging">,
): IAutoMoviePlaybackEvent | null {
  const { interaction, staged }: IAutoMovieCompilerFilm.IEvent = event;
  if (!interaction && staged?.kind !== "impact") return null;
  const entry: number | undefined = reader.entryIndex(event.entryId);
  if (entry === undefined)
    throw new Error("Unknown event occurrence " + event.entryId);
  const clock: Pick<IAutoMoviePlaybackEvent, "entry" | "shot" | "shotTime" | "time" | "globalTime"> = {
    entry,
    shot: event.shotId,
    shotTime: event.shotSecond,
    time: event.shotSecond,
    globalTime: event.productionSecond,
  };
  if (!interaction) return impact(event, staged!, reader, clock);
  const { velocity, normal, impulse, exit, filmSecond: _second, occurrence: _occurrence, force: _force, ...source } = interaction;
  return {
    ...source,
    ...clock,
    ...(velocity ? { velocity } : {}),
    ...(normal ? { normal } : {}),
    ...(impulse ? { impulse } : {}),
    ...(exit ? { exit } : {}),
  };
}

/** The first body strikes the second, whose surface looks against the normal of the touch. */
function impact(
  event: IAutoMovieCompilerFilm.IEvent,
  { bodies, point, normal, impulse }: IAutoMovieStagedEvent,
  reader: Pick<IAutoMovieProductionReader, "staging">,
  clock: Pick<IAutoMoviePlaybackEvent, "entry" | "shot" | "shotTime" | "time" | "globalTime">,
): IAutoMoviePlaybackEvent {
  const staging: ReturnType<IAutoMovieProductionReader["staging"]> = reader.staging(
    event.entryId,
  );
  const known: IAutoMovieStagedMotion["bodies"] = staging.success
    ? staging.value.motion.bodies
    : [];
  const nameOf = (number: number | undefined): string | null => known[number ??
    -1]?.id ??
    null;
  const outward: IAutoMovieVector3 | null = normal &&
    { x: -normal.x, y: -normal.y, z: -normal.z };
  return {
    id: event.id,
    kind: "contact",
    source: "collisionSolver",
    ...clock,
    actor: nameOf(bodies[0]),
    target: nameOf(bodies[1]),
    object: null,
    point,
    actionIndex: null,
    reaction: null,
    ...(outward ? { normal: outward } : {}),
    ...(impulse ? { impulse } : {}),
  };
}
