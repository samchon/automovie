import type {
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Layer the parts in order, keeping the first input per name and the last declared base. */
export function joinHumanParts(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanPreparedPart {
  type Rows = Omit<IAutoMovieMotionHumanPreparedPart, "flights" | "wields" | "ends" | "bears">;
  const joined: {
    [Key in keyof Rows]-?: NonNullable<Rows[Key]>[number][];
  } = {
    tracks: [],
    inputs: [],
    events: [],
    contacts: [],
    claims: [],
    defaults: [],
    variations: [],
    holds: [],
    wears: [],
    mounts: [],
    drives: [],
    launches: [],
    cues: [],
    weapons: [],
    modifiers: [],
    limits: [],
    forces: [],
  };
  let names: Set<string> | undefined;
  let flights: number = 0;
  let wields: IAutoMovieMotionHumanPreparedPart["wields"];
  let ends: IAutoMovieMotionHumanPreparedPart["ends"];
  let bears: IAutoMovieMotionHumanPreparedPart["bears"];
  // Collect live track and other part fields before indexing input names so
  // any live track getter mutations are reflected in the joined input table
  // (Gaffer's indexed TweakPlug::applyElementwiseTweak, 904ac737). Read each
  // `input.name` once per input.
  for (const part of parts) {
    append(joined.tracks, part.tracks);
    append(joined.events, part.events);
    append(joined.contacts, part.contacts);
    append(joined.claims, part.claims);
    append(joined.defaults, part.defaults);
    append(joined.variations, part.variations);
    append(joined.holds, part.holds);
    append(joined.wears, part.wears);
    append(joined.mounts, part.mounts);
    append(joined.drives, part.drives);
    append(joined.launches, part.launches);
    append(joined.cues, part.cues);
    append(joined.weapons, part.weapons);
    if (part.modifiers !== undefined) append(joined.modifiers, part.modifiers);
    append(joined.limits, part.limits);
    append(joined.forces, part.forces);
    flights += part.flights;
    wields ??= part.wields;
    ends = part.ends ?? ends;
    bears ??= part.bears;
  }
  for (const part of parts) {
    for (const input of part.inputs) {
      const name: string = input.name;
      names ??= new Set();
      if (names.has(name)) continue;
      names.add(name);
      joined.inputs.push(input);
    }
  }
  return {
    ...joined,
    flights,
    ...(wields === undefined ? {} : { wields }),
    ...(ends === undefined ? {} : { ends }),
    ...(bears === undefined ? {} : { bears }),
  };
}

function append<T>(target: T[], source: readonly T[]): void {
  for (const item of source) target.push(item);
}
