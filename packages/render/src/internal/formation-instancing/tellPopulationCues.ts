import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledPopulation,
  IAutoMovieConstraintError,
  IAutoMovieFormationMotion,
} from "@automovie/interface";

import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";

/**
 * Tell where a cue asks what the population does not have: a motion that a model
 * does not repeat, or a layout with fewer places than members.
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
): IAutoMovieConstraintError[] {
  const errors: IAutoMovieConstraintError[] = [];
  for (const [index, { id, formation, gait, layout }] of motions.entries()) {
    if (formation !== population.id) continue;
    const cue: string = `Population "${population.id}" cue "${id}"`;
    if (gait !== undefined) {
      // Every level is drawn at some distance, so each must have the motion.
      const lacking: string[] = [...representations].flatMap(
        ([prototype, tiers]): string[] =>
          [...tiers].flatMap(([tier, { cycle }]): string[] =>
            cycle?.takes.has(gait) === true ? [] : [`${prototype}/${tier}`],
          ),
      );
      if (lacking.length !== 0)
        errors.push({
          domain: "constraint",
          kind: "coverage",
          severity: "error",
          path: `$input.motions[${index}].gait`,
          value: gait,
          expected: "The name of a motion that every model of the population repeats",
          reason: `${cue} calls for the motion "${gait}", which the models of ${lacking.join(", ")} do not repeat. They play their first motion, or stand.`,
          fix: "Give one period of this motion to each named model in `cycles`, or name a motion that they have.",
        });
    }
    if (layout === undefined) continue;
    const room: number = AutoMovieGeometryPopulationRuntime.populationRoom(
      layout,
      population.routes,
    );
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
