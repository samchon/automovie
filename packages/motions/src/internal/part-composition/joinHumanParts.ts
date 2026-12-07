import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Layer the parts in order, keeping the first input per name and the last declared base. */
export function joinHumanParts(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanPreparedPart {
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
  );
  const ends: IAutoMovieMotionHumanPreparedPart["ends"] = parts.reduce(
    (
      last: IAutoMovieMotionHumanPreparedPart["ends"],
      part: IAutoMovieMotionHumanPreparedPart,
    ): IAutoMovieMotionHumanPreparedPart["ends"] => part.ends ?? last,
    undefined,
  );
  let wields: IAutoMovieMotionHumanPreparedPart["wields"];
  for (const part of parts) {
    wields = part.wields;
    if (wields !== undefined) break;
  }
  // Keep the first insertion in order, as in Gaffer's indexed
  // TweakPlug::applyElementwiseTweak (904ac737).
  const names: Set<string> = new Set();
  return {
    tracks: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["tracks"] =>
        part.tracks,
    ),
    inputs: inputs.filter((input: IAutoMovieMotionHumanPreparedInput): boolean => {
      const name: string = input.name;
      if (names.has(name)) return false;
      names.add(name);
      return true;
    }),
    events: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["events"] =>
        part.events,
    ),
    contacts: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["contacts"] =>
        part.contacts,
    ),
    claims: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["claims"] =>
        part.claims,
    ),
    defaults: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["defaults"] =>
        part.defaults,
    ),
    variations: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["variations"] =>
        part.variations,
    ),
    holds: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["holds"] =>
        part.holds,
    ),
    wears: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["wears"] =>
        part.wears,
    ),
    mounts: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["mounts"] =>
        part.mounts,
    ),
    drives: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["drives"] =>
        part.drives,
    ),
    launches: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["launches"] =>
        part.launches,
    ),
    cues: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["cues"] =>
        part.cues,
    ),
    weapons: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["weapons"] =>
        part.weapons,
    ),
    modifiers: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): readonly string[] =>
        part.modifiers ?? [],
    ),
    limits: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["limits"] =>
        part.limits,
    ),
    forces: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["forces"] =>
        part.forces,
    ),
    flights: parts.reduce(
      (sum: number, part: IAutoMovieMotionHumanPreparedPart): number =>
        sum + part.flights,
      0,
    ),
    ...(wields === undefined ? {} : { wields }),
    ...(ends === undefined ? {} : { ends }),
  };
}
