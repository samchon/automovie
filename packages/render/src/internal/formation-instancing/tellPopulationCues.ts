import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledPopulation,
  IAutoMovieConstraintError,
  IAutoMovieFormationMotion,
} from "@automovie/interface";

import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";

/**
 * Tell where the cues and the population do not fit: a cue asks for a motion that a
 * model does not repeat or for a layout with fewer places than members, or a model
 * repeats a motion that travels and no cue carries the population on.
 *
 * @param roomOf How many members a layout has places for, by the readers that place them.
 */
export function tellPopulationCues(
  population: IAutoMovieCompiledPopulation,
  motions: readonly IAutoMovieFormationMotion[],
  representations: ReadonlyMap<
    string,
    ReadonlyMap<
      IAutoMovieCompiledFormationLod["tier"],
      IFormationTierRepresentation
    >
  >,
  roomOf: AutoMovieGeometryPopulationFormation.IFormationSlots["room"],
): IAutoMovieConstraintError[] {
  const errors: IAutoMovieConstraintError[] = [];
  // The steps of a motion that travels are counted by the way, so they need one.
  const carried: boolean = motions.some(
    ({ formation, motion, from, to }): boolean =>
      formation === population.id &&
      (motion !== undefined ||
        from.facingOffsetDeg !== to.facingOffsetDeg ||
        from.translation.x !== to.translation.x ||
        from.translation.y !== to.translation.y ||
        from.translation.z !== to.translation.z),
  );
  const travelling: string[] = [...representations].flatMap(
    ([prototype, tiers]): string[] => {
      const names: ReadonlySet<string> = new Set(
        [...tiers.values()].flatMap(({ cycle }): string[] =>
          cycle !== null && cycle.fallback.strideMeters > 0
            ? [cycle.fallback.motion]
            : [],
        ),
      );
      return [...names].map((motion): string => `"${motion}" of ${prototype}`);
    },
  );
  if (!carried && travelling.length !== 0)
    errors.push({
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      path: "$input.motions",
      value: motions.length,
      expected: "A cue that carries the population over the way of its motion",
      reason: `Population "${population.id}" repeats a motion that travels, ${travelling.join(", ")}, and no cue carries it on. Its members hold the first instant of that motion.`,
      fix: "Give a cue of this population whose placement changes, or bake a motion that stays in place.",
    });
  for (const [index, { id, formation, motion, layout }] of motions.entries()) {
    if (formation !== population.id) continue;
    const cue: string = `Population "${population.id}" cue "${id}"`;
    if (motion !== undefined) {
      // Every level is drawn at some distance, so each must have the motion.
      const lacking: string[] = [...representations].flatMap(
        ([prototype, tiers]): string[] =>
          [...tiers].flatMap(([tier, { cycle }]): string[] =>
            cycle?.takes.has(motion) === true ? [] : [`${prototype}/${tier}`],
          ),
      );
      if (lacking.length !== 0)
        errors.push({
          domain: "constraint",
          kind: "coverage",
          severity: "error",
          path: `$input.motions[${index}].motion`,
          value: motion,
          expected: "The name of a motion that every model of the population repeats",
          reason: `${cue} calls for the motion "${motion}", which the models of ${lacking.join(", ")} do not repeat. They play their first motion, or stand.`,
          fix: "Give one period of this motion to each named model in `cycles`, or name a motion that they have.",
        });
    }
    if (layout === undefined) continue;
    const room: number = roomOf(layout);
    // A grid without an outline continues past its places.
    if (
      room >= population.count ||
      (room > 0 && layout.kind === "grid" && layout.outline === undefined)
    )
      continue;
    errors.push({
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      path: `$input.motions[${index}].layout`,
      value: layout.kind,
      expected: `A layout with ${population.count} places`,
      reason: `${cue} rearranges ${population.count} members and has places for ${room}. The others stay where they are.`,
      fix: "State a layout with a place for each member, or name a route of the world.",
    });
  }
  return errors;
}
